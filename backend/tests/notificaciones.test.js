import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'
import { mensajero } from '../src/notificaciones/enviar.js'

const movil = (nombre, host = 'fcm.googleapis.com') => ({
  endpoint: `https://${host}/fcm/send/${nombre}`,
  keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
})

describe.skipIf(!process.env.DATABASE_URL)('notificaciones', () => {
  const app = createApp()
  let ana, luz, viaje, enviados

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const llegan = (cuantos) => vi.waitFor(() => expect(enviados).toHaveLength(cuantos), { timeout: 5000 })
  const recordar = (secreto = 'secreto-de-los-recordatorios-de-prueba') =>
    request(app).post('/recordatorios').set('Authorization', `Bearer ${secreto}`)

  beforeEach(async () => {
    enviados = []
    mensajero.enviar = async ({ endpoint }, texto) => {
      if (endpoint.endsWith('caducado')) throw Object.assign(new Error('ya no existe'), { statusCode: 410 })
      if (endpoint.endsWith('averiado')) throw Object.assign(new Error('otro día'), { statusCode: 500 })
      enviados.push({ a: endpoint.split('/').at(-1), ...JSON.parse(texto) })
    }
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('luz@ejemplo.test', 'x', 'Luz') RETURNING id, nombre`,
    )
    ;[ana, luz] = ['Ana', 'Luz'].map((nombre) => cliente(rows.find((fila) => fila.nombre === nombre).id))
    const datos = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-17' }
    viaje = `/viajes/${(await ana('post', '/viajes', datos)).body.viaje.id}`
    await luz('post', '/viajes/unirse', { codigo: (await ana('get', viaje)).body.viaje.codigo_invitacion })
  })
  afterAll(() => pool.end())

  it('llega a todos los dispositivos del resto, no a quien hace el cambio', async () => {
    await ana('post', '/notificaciones', movil('ana'))
    expect((await luz('post', '/notificaciones', movil('luz-movil'))).status).toBe(204)
    await luz('post', '/notificaciones', movil('luz-tablet', 'web.push.apple.com'))
    await ana('post', `${viaje}/actividades`, { titulo: 'Fado', tipo: 'otro', fecha: '2027-05-15' })
    await llegan(2)
    expect(enviados.map(({ a }) => a).sort()).toEqual(['luz-movil', 'luz-tablet'])
    expect(enviados[0]).toMatchObject({ titulo: 'Lisboa', texto: 'Ana ha añadido «Fado» al itinerario', ruta: `${viaje}/itinerario` })
  })

  it('lo pequeño no suena, y varias cosas seguidas comparten etiqueta', async () => {
    await luz('post', '/notificaciones', movil('luz'))
    await ana('post', `${viaje}/equipaje`, { texto: 'Cepillo' })
    for (const titulo of ['Fado', 'Cena']) await ana('post', `${viaje}/actividades`, { titulo, tipo: 'otro', fecha: '2027-05-15' })
    await llegan(2)
    expect(enviados.map(({ texto }) => texto)).toContain('Ana ha añadido 2 actividades al itinerario')
    expect(enviados[0].etiqueta).toBe(enviados[1].etiqueta)
  })

  it('olvida los dispositivos que ya no existen, pero no los que fallan', async () => {
    for (const nombre of ['caducado', 'averiado', 'bueno']) await luz('post', '/notificaciones', movil(nombre))
    await ana('post', `${viaje}/votaciones`, { pregunta: '¿Playa?', opciones: ['Sí', 'No'] })
    await llegan(1)
    await vi.waitFor(async () => expect((await pool.query('SELECT 1 FROM suscripciones')).rowCount).toBe(2), { timeout: 5000 })
  })

  it('un dispositivo es de quien tiene la sesión, y solo esa persona lo da de baja', async () => {
    await ana('post', '/notificaciones', movil('compartido'))
    await luz('post', '/notificaciones', { ...movil('compartido'), saludar: true })
    await llegan(1)
    const { endpoint } = movil('compartido')
    const quedan = async () => (await pool.query('SELECT 1 FROM suscripciones')).rowCount
    expect((await ana('delete', '/notificaciones', { endpoint })).status).toBe(204)
    expect(await quedan()).toBe(1)
    await luz('delete', '/notificaciones', { endpoint })
    expect(await quedan()).toBe(0)
  })

  it('solo admite los servicios de los navegadores (400) y exige sesión (401)', async () => {
    const malos = ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://fcm.googleapis.com.malo.test/x',
      'https://malopush.apple.com/x', 'https://fcm.googleapis.com:8443/x', 'https://yo@fcm.googleapis.com/x', 'hola']
    for (const endpoint of malos) {
      expect((await ana('post', '/notificaciones', { ...movil('x'), endpoint })).status, endpoint).toBe(400)
    }
    expect((await ana('post', '/notificaciones', { endpoint: movil('x').endpoint })).status).toBe(400)
    expect((await request(app).post('/notificaciones').send(movil('x'))).status).toBe(401)
    expect((await request(app).get('/notificaciones/clave')).status).toBe(401)
    expect((await ana('get', '/notificaciones/clave')).body).toEqual({ clave: 'publica-de-prueba' })
  })

  it('recuerda a todo el grupo el plazo para cancelar, una sola vez y con el secreto', async () => {
    await ana('post', '/notificaciones', movil('ana'))
    await luz('post', '/notificaciones', movil('luz'))
    const { rows } = await pool.query(
      `SELECT to_char((now() AT TIME ZONE 'Europe/Madrid')::date + n, 'YYYY-MM-DD') AS dia FROM (VALUES (1), (2)) t (n)`,
    )
    for (const [i, { dia }] of rows.entries()) {
      const res = await ana('post', `${viaje}/alojamientos`, {
        nombre: `Hotel ${i + 1}`, direccion: 'Calle 1', fecha_entrada: '2027-05-14', fecha_salida: '2027-05-17', cancelar_hasta: dia,
      })
      expect(res.status).toBe(201)
    }
    await llegan(2)
    enviados = []
    expect((await recordar('otro')).status).toBe(401)
    expect((await request(app).post('/recordatorios')).status).toBe(401)
    expect((await recordar()).body).toEqual({ enviados: 1 })
    expect(enviados.map(({ a }) => a).sort()).toEqual(['ana', 'luz'])
    expect(enviados[0].texto).toBe('Mañana es el último día para cancelar gratis «Hotel 1»')
    expect((await recordar()).body).toEqual({ enviados: 0 })
  })

  it('al día siguiente de volver, recuerda votar los premios si aún no se han dado', async () => {
    await luz('post', '/notificaciones', movil('luz'))
    const { id } = (await ana('get', viaje)).body.viaje
    await pool.query(
      `UPDATE viajes SET fecha_inicio = '2026-01-01', fecha_fin = (now() AT TIME ZONE 'Europe/Madrid')::date - 1 WHERE id = $1`,
      [id],
    )
    enviados = []
    expect((await recordar()).body).toEqual({ enviados: 1 })
    expect(enviados).toMatchObject([{ a: 'luz', ruta: `/viajes/${id}/premios` }])
    expect((await recordar()).body).toEqual({ enviados: 0 })
    await pool.query('UPDATE viajes SET premios_abiertos_at = now()')
    await pool.query('DELETE FROM recordatorios')
    expect((await recordar()).body).toEqual({ enviados: 0 })
  })
})
