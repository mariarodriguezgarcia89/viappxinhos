import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'
import { TIPOS_ACTIVIDAD } from '../src/viajes/esquemas.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)

const datosActividad = {
  titulo: 'Torre de Belém',
  tipo: 'monumento',
  fecha: '2027-05-15',
  hora: '10:00',
  lugar: 'Belém',
  nota: 'Llevar las entradas',
  enlace: 'https://www.torrebelem.gov.pt/',
}

describe.skipIf(!hayBaseDeDatos)('itinerario y equipaje', () => {
  const app = createApp()
  let ana, luz, eva, viaje, viajeDeEva

  const pedir = (quien, metodo, ruta, cuerpo) => {
    const peticion = request(app)[metodo](ruta).set('Authorization', `Bearer ${firmarToken(quien)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }

  // Ana y Luz comparten viaje; Eva tiene el suyo.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `WITH u AS (
         INSERT INTO usuarias (email, password_hash, nombre)
         VALUES ('ana@ejemplo.test', 'x', 'Ana'), ('luz@ejemplo.test', 'x', 'Luz'), ('eva@ejemplo.test', 'x', 'Eva')
         RETURNING id, nombre
       ), v AS (
         INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, codigo_invitacion)
         VALUES ('Lisboa', 'Lisboa', '2027-05-14', '2027-05-17', 'CODIGOUNO'),
                ('Roma', 'Roma', '2027-06-01', '2027-06-03', 'CODIGODOS')
         RETURNING id, nombre
       ), p AS (
         INSERT INTO participantes (viaje_id, usuaria_id)
         SELECT v.id, u.id FROM u JOIN v ON (v.nombre = 'Roma') = (u.nombre = 'Eva')
       )
       SELECT * FROM u UNION ALL SELECT * FROM v`,
    )
    const id = (nombre) => rows.find((fila) => fila.nombre === nombre).id
    ;[ana, luz, eva, viaje, viajeDeEva] = ['Ana', 'Luz', 'Eva', 'Lisboa', 'Roma'].map(id)
  })

  afterAll(async () => {
    await pool.end()
  })

  describe('actividades', () => {
    const ruta = () => `/viajes/${viaje}/actividades`

    it('cualquiera del viaje las añade, edita y borra', async () => {
      const creada = await pedir(ana, 'post', ruta(), datosActividad)
      expect(creada.status).toBe(201)
      expect(creada.body.actividad).toMatchObject(datosActividad)

      const deUna = `${ruta()}/${creada.body.actividad.id}`
      const editada = await pedir(luz, 'put', deUna, { titulo: 'Paseo', tipo: 'otro', fecha: '2027-05-16', hora: '', nota: ' ' })
      expect(editada.status).toBe(200)
      expect(editada.body.actividad).toMatchObject({
        titulo: 'Paseo', tipo: 'otro', fecha: '2027-05-16', hora: null, lugar: null, nota: null, enlace: null,
      })

      expect((await pedir(luz, 'delete', deUna)).status).toBe(204)
      expect((await pedir(luz, 'delete', deUna)).status).toBe(404)
      expect((await pedir(ana, 'get', ruta())).body.actividades).toEqual([])
    })

    it('salen por día y hora, y sin hora al final del día', async () => {
      for (const [titulo, fecha, hora] of [
        ['Sin hora', '2027-05-15', null],
        ['Tarde', '2027-05-15', '18:30'],
        ['Otro día', '2027-05-16', '08:00'],
        ['Mañana', '2027-05-15', '09:05'],
      ]) {
        await pedir(ana, 'post', ruta(), { ...datosActividad, titulo, fecha, hora })
      }
      const { actividades } = (await pedir(luz, 'get', ruta())).body
      expect(actividades.map((a) => a.titulo)).toEqual(['Mañana', 'Tarde', 'Sin hora', 'Otro día'])
      expect(actividades[0].hora).toBe('09:05')
    })

    it('valida los datos (400 con detalles por campo)', async () => {
      const res = await pedir(ana, 'post', ruta(), {
        titulo: '', tipo: 'fiesta', fecha: '2027-02-30', hora: '25:00', enlace: 'javascript:alert(1)',
      })
      expect(res.status).toBe(400)
      expect(res.body.detalles.map((d) => d.campo).sort()).toEqual(['enlace', 'fecha', 'hora', 'tipo', 'titulo'])
    })

    it('los tipos son los mismos que en la base de datos', async () => {
      const { rows } = await pool.query('SELECT unnest(enum_range(NULL::tipo_actividad))::text AS tipo')
      expect(rows.map((fila) => fila.tipo)).toEqual(TIPOS_ACTIVIDAD)
    })
  })

  describe('equipaje', () => {
    const ruta = () => `/viajes/${viaje}/equipaje`

    it('la lista es común: se añade, marca, desmarca y borra', async () => {
      const creado = await pedir(ana, 'post', ruta(), { texto: '  Secador ' })
      expect(creado.status).toBe(201)
      expect(creado.body.elemento).toMatchObject({ texto: 'Secador', hecho: false })

      const deUno = `${ruta()}/${creado.body.elemento.id}`
      expect((await pedir(luz, 'patch', deUno, { hecho: true })).body.elemento.hecho).toBe(true)
      expect((await pedir(ana, 'get', ruta())).body.equipaje).toMatchObject([{ texto: 'Secador', hecho: true }])
      expect((await pedir(ana, 'patch', deUno, { hecho: false })).body.elemento.hecho).toBe(false)
      expect((await pedir(luz, 'delete', deUno)).status).toBe(204)
      expect((await pedir(luz, 'patch', deUno, { hecho: true })).status).toBe(404)
    })

    it('valida los datos (400)', async () => {
      expect((await pedir(ana, 'post', ruta(), { texto: ' ' })).status).toBe(400)
      expect((await pedir(ana, 'post', ruta(), { texto: 'x'.repeat(121) })).status).toBe(400)
      const { elemento } = (await pedir(ana, 'post', ruta(), { texto: 'Crema' })).body
      expect((await pedir(ana, 'patch', `${ruta()}/${elemento.id}`, { hecho: 'sí' })).status).toBe(400)
    })
  })

  it('desde fuera del viaje no se ve ni se toca nada (404), tampoco colándose por un viaje propio', async () => {
    const { actividad } = (await pedir(ana, 'post', `/viajes/${viaje}/actividades`, datosActividad)).body
    const { elemento } = (await pedir(ana, 'post', `/viajes/${viaje}/equipaje`, { texto: 'Crema' })).body

    const intentos = [
      ['get', `/viajes/${viaje}/actividades`],
      ['post', `/viajes/${viaje}/actividades`, datosActividad],
      ['get', `/viajes/${viaje}/equipaje`],
      ['post', `/viajes/${viaje}/equipaje`, { texto: 'Intrusa' }],
      ...[viaje, viajeDeEva].flatMap((id) => [
        ['put', `/viajes/${id}/actividades/${actividad.id}`, { ...datosActividad, titulo: 'Robada' }],
        ['delete', `/viajes/${id}/actividades/${actividad.id}`],
        ['patch', `/viajes/${id}/equipaje/${elemento.id}`, { hecho: true }],
        ['delete', `/viajes/${id}/equipaje/${elemento.id}`],
      ]),
    ]
    const respuestas = await Promise.all(intentos.map((intento) => pedir(eva, ...intento)))
    expect(respuestas.map((r) => r.status)).toEqual(intentos.map(() => 404))

    expect((await pedir(ana, 'get', `/viajes/${viaje}/actividades`)).body.actividades).toEqual([actividad])
    expect((await pedir(ana, 'get', `/viajes/${viaje}/equipaje`)).body.equipaje).toEqual([elemento])
  })

  it('exige sesión (401)', async () => {
    expect((await request(app).get(`/viajes/${viaje}/actividades`)).status).toBe(401)
    expect((await request(app).get(`/viajes/${viaje}/equipaje`)).status).toBe(401)
  })
})
