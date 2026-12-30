import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'
import { mensajero } from '../src/notificaciones/enviar.js'

describe.skipIf(!process.env.DATABASE_URL)('gritos', () => {
  let app, ana, luz, eva, viaje

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const gritar = (quien, texto) => quien('post', `${viaje}/gritos`, { texto })
  const pendientes = async (quien) => (await quien('get', '/gritos')).body.gritos
  const guardados = async () => (await pool.query('SELECT 1 FROM gritos')).rowCount

  beforeEach(async () => {
    app = createApp({ viajes: { maxGritos: 7 } })
    mensajero.enviar = async () => {}
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('luz@ejemplo.test', 'x', 'Luz'), ('eva@ejemplo.test', 'x', 'Eva') RETURNING id, nombre`,
    )
    ;[ana, luz, eva] = ['Ana', 'Luz', 'Eva'].map((n) => cliente(rows.find(({ nombre }) => nombre === n).id))
    const datos = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-17' }
    viaje = `/viajes/${(await ana('post', '/viajes', datos)).body.viaje.id}`
  })
  const unir = async (...quienes) => {
    const { codigo_invitacion: codigo } = (await ana('get', viaje)).body.viaje
    for (const quien of quienes) await quien('post', '/viajes/unirse', { codigo })
  }
  afterAll(() => pool.end())

  it('le llega al resto, no a quien lo suelta, y suena en el móvil', async () => {
    await unir(luz)
    const enviar = vi.fn(async () => {})
    mensajero.enviar = enviar
    await luz('post', '/notificaciones', {
      endpoint: 'https://fcm.googleapis.com/fcm/send/luz', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
    })
    expect((await gritar(ana, ' ¡La cuenta! ')).status).toBe(201)
    expect(await pendientes(ana)).toEqual([])
    expect(await pendientes(luz)).toMatchObject([{ texto: '¡La cuenta!', viaje: 'Lisboa', autora: { nombre: 'Ana', avatar: null } }])
    await vi.waitFor(() => expect(enviar).toHaveBeenCalledOnce(), { timeout: 5000 })
    expect(JSON.parse(enviar.mock.calls[0][1])).toMatchObject({ titulo: 'Ana pega un grito', texto: '«¡La cuenta!» · Lisboa' })
  })

  it('visto por cada cual; al verlo todo el mundo, se borra', async () => {
    await unir(luz, eva)
    await gritar(ana, 'Uno')
    await gritar(ana, 'Dos')
    const [uno, dos] = await pendientes(luz)
    expect((await luz('post', `/gritos/${uno.id}/visto`)).status).toBe(204)
    expect((await pendientes(luz)).map(({ texto }) => texto)).toEqual(['Dos'])
    expect(await pendientes(eva)).toHaveLength(2)
    await luz('post', `/gritos/${dos.id}/visto`)
    await eva('post', `/gritos/${dos.id}/visto`) // también el anterior
    expect(await pendientes(eva)).toEqual([])
    await vi.waitFor(async () => expect(await guardados()).toBe(0), { timeout: 5000 })
  })

  it('salen como mucho los cinco últimos, en orden, y los que sobran no vuelven', async () => {
    await unir(luz)
    for (const n of [1, 2, 3, 4, 5, 6]) await gritar(ana, `Grito ${n}`)
    const lista = await pendientes(luz)
    expect(lista.map(({ texto }) => texto)).toEqual([2, 3, 4, 5, 6].map((n) => `Grito ${n}`))
    await luz('post', `/gritos/${lista.at(-1).id}/visto`)
    expect(await pendientes(luz)).toEqual([])
  })

  it('caducan a la semana', async () => {
    await unir(luz)
    await gritar(ana, 'Viejo')
    await pool.query(`UPDATE gritos SET created_at = now() - interval '8 days'`)
    expect(await pendientes(luz)).toEqual([])
  })

  it('solo desde dentro del viaje, con texto y con alguien que lo oiga', async () => {
    expect((await gritar(ana, 'Hola')).status).toBe(409)
    await unir(luz)
    expect((await gritar(eva, 'Hola')).status).toBe(404)
    expect((await request(app).get('/gritos')).status).toBe(401)
    for (const malo of ['', '  ', 'a'.repeat(121)]) expect((await gritar(ana, malo)).status).toBe(400)
    await gritar(ana, 'Hola')
    const [{ id }] = await pendientes(luz)
    await eva('post', `/gritos/${id}/visto`)
    expect(await pendientes(luz)).toHaveLength(1)
  })

  it('con límite, para no volver loco al grupo (429)', async () => {
    await unir(luz)
    for (let n = 0; n < 7; n++) expect((await gritar(ana, 'Otra vez')).status).toBe(201)
    expect((await gritar(ana, 'Otra vez')).status).toBe(429)
    expect((await gritar(luz, 'Para ya')).status).toBe(201)
  })
})
