import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)

const actividad = { titulo: 'Paseo en barco', tipo: 'tour', fecha: '2027-05-15', hora: '10:00' }
const alojamiento = { nombre: 'Piso centro', direccion: 'Calle Mayor, 8', fecha_entrada: '2027-05-14', fecha_salida: '2027-05-17' }
const datosViaje = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-17' }

describe.skipIf(!hayBaseDeDatos)('avisos', () => {
  const app = createApp()
  let ana, luz, eva, viaje

  const pedir = (quien, metodo, ruta, cuerpo) => {
    const peticion = request(app)[metodo](ruta).set('Authorization', `Bearer ${firmarToken(quien)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const avisosDe = async (quien) => (await pedir(quien, 'get', '/avisos')).body.avisos
  const tipos = async (quien) => (await avisosDe(quien)).map((a) => a.tipo).reverse()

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
    ;[ana, luz, eva, viaje] = ['Ana', 'Luz', 'Eva', 'Lisboa'].map(id)
  })

  afterAll(async () => {
    await pool.end()
  })

  it('cada cambio en el viaje avisa al resto, con quién, qué y en qué viaje', async () => {
    for (const [ruta, datos, clave, cambio] of [
      ['actividades', actividad, 'actividad', { ...actividad, titulo: 'Paseo largo' }],
      ['alojamientos', alojamiento, 'alojamiento', { ...alojamiento, nombre: 'Hotel' }],
    ]) {
      const base = `/viajes/${viaje}/${ruta}`
      const { id } = (await pedir(ana, 'post', base, datos)).body[clave]
      const editado = await pedir(ana, 'put', `${base}/${id}`, cambio)
      expect(editado.body[clave]).not.toHaveProperty('cambiado')
      await pedir(ana, 'delete', `${base}/${id}`)
    }
    const equipaje = `/viajes/${viaje}/equipaje`
    const { id } = (await pedir(ana, 'post', equipaje, { texto: 'Crema' })).body.elemento
    await pedir(ana, 'patch', `${equipaje}/${id}`, { hecho: true })
    await pedir(ana, 'patch', `${equipaje}/${id}`, { hecho: false })
    await pedir(ana, 'delete', `${equipaje}/${id}`)
    await pedir(ana, 'put', `/viajes/${viaje}`, { ...datosViaje, destino: 'Oporto' })

    expect(await tipos(luz)).toEqual([
      'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
      'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
      'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado',
      'viaje',
    ])
    expect((await avisosDe(luz)).at(-1)).toMatchObject({
      autora: 'Ana', viaje: 'Lisboa', viaje_id: viaje, detalle: 'Paseo en barco', cuantos: 1,
    })
    // Quien lo hace no recibe nada, y quien no está en el viaje tampoco.
    expect(await avisosDe(ana)).toEqual([])
    expect(await avisosDe(eva)).toEqual([])
  })

  it('unirse avisa una sola vez, aunque se repita el código', async () => {
    await pedir(eva, 'post', '/viajes/unirse', { codigo: 'CODIGOUNO' })
    await pedir(eva, 'post', '/viajes/unirse', { codigo: 'CODIGOUNO' })
    expect(await avisosDe(ana)).toMatchObject([{ tipo: 'union', autora: 'Eva', cuantos: 0 }])
    expect(await tipos(luz)).toEqual(['union'])
    expect(await avisosDe(eva)).toEqual([])
  })

  it('lo seguido se agrupa: 15 cosas son un aviso, también si llegan a la vez', async () => {
    const cosas = Array.from({ length: 15 }, (_, i) => ({ texto: `Cosa ${i}` }))
    await Promise.all(cosas.map((cosa) => pedir(ana, 'post', `/viajes/${viaje}/equipaje`, cosa)))
    expect(await avisosDe(luz)).toMatchObject([{ tipo: 'equipaje_nuevo', cuantos: 15 }])
  })

  it('cambiar varias veces lo mismo cuenta como una cosa, y guardar sin cambios no avisa', async () => {
    const base = `/viajes/${viaje}/actividades`
    const { id } = (await pedir(ana, 'post', base, actividad)).body.actividad
    await pedir(ana, 'put', `${base}/${id}`, actividad)
    await pedir(ana, 'put', `/viajes/${viaje}`, datosViaje)
    expect(await tipos(luz)).toEqual(['actividad_nueva'])

    await pedir(ana, 'put', `${base}/${id}`, { ...actividad, titulo: 'Uno' })
    await pedir(ana, 'put', `${base}/${id}`, { ...actividad, titulo: 'Dos' })
    expect((await avisosDe(luz))[0]).toMatchObject({ tipo: 'actividad_cambiada', cuantos: 1, detalle: 'Dos' })
  })

  it('al verlos desaparecen, y lo que llega entre medias no se pierde', async () => {
    const anadir = (texto) => pedir(ana, 'post', `/viajes/${viaje}/equipaje`, { texto })
    await anadir('Crema')
    const [antes] = await avisosDe(luz)
    await anadir('Toalla')
    await pedir(luz, 'post', '/avisos/vistos', { ids: [antes.id] })
    const [ahora] = await avisosDe(luz)
    expect(ahora).toMatchObject({ cuantos: 2, detalle: 'Toalla' })

    expect((await pedir(luz, 'post', '/avisos/vistos', { ids: [ahora.id] })).status).toBe(204)
    expect(await avisosDe(luz)).toEqual([])
    await anadir('Gafas')
    expect(await avisosDe(luz)).toMatchObject([{ cuantos: 1, detalle: 'Gafas' }])
  })

  it('nadie ve ni marca los avisos de otra persona ni de un viaje en el que no está', async () => {
    await pedir(ana, 'post', `/viajes/${viaje}/equipaje`, { texto: 'Crema' })
    const [aviso] = await avisosDe(luz)
    for (const otra of [ana, eva]) {
      expect(await avisosDe(otra)).toEqual([])
      expect((await pedir(otra, 'post', '/avisos/vistos', { ids: [aviso.id] })).status).toBe(204)
    }
    expect(await avisosDe(luz)).toHaveLength(1)

    await pool.query('DELETE FROM participantes WHERE usuaria_id = $1', [luz])
    expect(await avisosDe(luz)).toEqual([])
  })

  it('al borrar una cuenta se van sus avisos y los que hablan de ella', async () => {
    await pedir(ana, 'post', `/viajes/${viaje}/equipaje`, { texto: 'Crema' })
    await pedir(luz, 'post', `/viajes/${viaje}/equipaje`, { texto: 'Toalla' })
    await pool.query('DELETE FROM usuarias WHERE id = $1', [ana])
    expect((await pool.query('SELECT 1 FROM avisos')).rowCount).toBe(0)
  })

  it('exige sesión (401) y valida los datos (400)', async () => {
    expect((await request(app).get('/avisos')).status).toBe(401)
    expect((await request(app).post('/avisos/vistos').send({ ids: [] })).status).toBe(401)
    expect((await pedir(ana, 'post', '/avisos/vistos', { ids: ['x'] })).status).toBe(400)
    expect((await pedir(ana, 'post', '/avisos/vistos', {})).status).toBe(400)
  })
})
