import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

// El mismo «hoy» que usa el servidor, más los días que se pidan
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
const dentroDe = (dias) => new Date(Date.parse(hoy) + dias * 86400000).toISOString().slice(0, 10)

describe.skipIf(!process.env.DATABASE_URL)('cancelar gratis', () => {
  const app = createApp()
  let ids, ana, eva, sol, ruta, hotel, tren

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const pendientes = async (quien) => (await quien('get', '/cancelaciones')).body.cancelaciones.map((c) => c.nombre)

  // Ana y Eva van juntas; Sol no está en el viaje.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('eva@ejemplo.test', 'x', 'Eva'), ('sol@ejemplo.test', 'x', 'Sol') RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, sol] = ['Ana', 'Eva', 'Sol'].map((nombre) => cliente(ids[nombre]))
    const fechas = { fecha_inicio: dentroDe(20), fecha_fin: dentroDe(22) }
    const { viaje } = (await ana('post', '/viajes', { nombre: 'Oporto', destino: 'Oporto', ...fechas })).body
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [viaje.id, ids.Eva])
    ruta = `/viajes/${viaje.id}`
    hotel = {
      nombre: 'Hotel',
      direccion: 'Calle 1',
      fecha_entrada: dentroDe(20),
      fecha_salida: dentroDe(22),
      cancelar_hasta: dentroDe(3),
      reservado_por: ids.Ana,
    }
    tren = { tipo: 'tren', origen: 'Vigo', destino: 'Oporto', fecha_salida: dentroDe(20), cancelar_hasta: dentroDe(0) }
  })
  afterAll(() => pool.end())

  it('recuerda a todo el grupo lo que vence en una semana, primero lo más urgente', async () => {
    await ana('post', `${ruta}/alojamientos`, hotel)
    await ana('post', `${ruta}/transportes`, tren)
    for (const [nombre, dias] of [['Lejos', 8], ['Pasado', -1]]) {
      await ana('post', `${ruta}/alojamientos`, { ...hotel, nombre, cancelar_hasta: dentroDe(dias) })
    }
    expect(await pendientes(ana)).toEqual(['Vigo → Oporto', 'Hotel'])
    const { cancelaciones } = (await eva('get', '/cancelaciones')).body
    expect(cancelaciones[1]).toMatchObject({ tipo: 'alojamiento', viaje: 'Oporto', reservo: 'Ana', cancelar_hasta: dentroDe(3) })
    expect(await pendientes(sol)).toEqual([])
    expect((await request(app).get('/cancelaciones')).status).toBe(401)
  })

  it.each(['alojamientos', 'transportes'])('%s: al quedárosla deja de recordarse, y vuelve si cambia el día', async (tipo) => {
    const datos = tipo === 'alojamientos' ? hotel : tren
    const { id } = Object.values((await ana('post', `${ruta}/${tipo}`, datos)).body)[0]
    expect((await sol('post', `${ruta}/${tipo}/${id}/mantener`)).status).toBe(404)
    expect((await eva('post', `${ruta}/${tipo}/${id}/mantener`)).status).toBe(204)
    await eva('post', `${ruta}/${tipo}/${id}/mantener`)
    expect(await pendientes(ana)).toEqual([])
    const { avisos } = (await ana('get', '/avisos')).body
    expect(avisos.map((a) => [a.tipo, a.cuantos])).toEqual([['reserva_mantenida', 1]])

    // Cambiar otra cosa no lo reactiva
    const editado = await ana('put', `${ruta}/${tipo}/${id}`, { ...datos, nota: 'Hola' })
    expect(Object.values(editado.body)[0]).toMatchObject({ se_mantiene: true, cancelar_hasta: datos.cancelar_hasta })
    await ana('put', `${ruta}/${tipo}/${id}`, { ...datos, cancelar_hasta: dentroDe(4) })
    expect(await pendientes(eva)).toHaveLength(1)
  })

  it('nadie decide sobre la reserva de otro viaje', async () => {
    const { id } = (await ana('post', `${ruta}/alojamientos`, hotel)).body.alojamiento
    const suyo = (await sol('post', '/viajes', { nombre: 'X', destino: 'X', fecha_inicio: hoy, fecha_fin: hoy })).body.viaje
    expect((await sol('post', `/viajes/${suyo.id}/alojamientos/${id}/mantener`)).status).toBe(404)
    expect(await pendientes(ana)).toEqual(['Hotel'])
  })

  it('el último día no puede ser posterior a la reserva (400)', async () => {
    for (const [tipo, datos] of [['alojamientos', hotel], ['transportes', tren]]) {
      const res = await ana('post', `${ruta}/${tipo}`, { ...datos, cancelar_hasta: dentroDe(21) })
      expect(res.status).toBe(400)
      expect(res.body.detalles.map((d) => d.campo)).toEqual(['cancelar_hasta'])
    }
    expect((await ana('post', `${ruta}/alojamientos`, { ...hotel, cancelar_hasta: '' })).status).toBe(201)
  })
})
