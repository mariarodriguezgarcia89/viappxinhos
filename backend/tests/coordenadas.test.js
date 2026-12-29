import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const torre = { texto: 'Torre dos Clérigos', lat: 41.1458, lng: -8.6139 }

describe.skipIf(!process.env.DATABASE_URL)('coordenadas', () => {
  const app = createApp()
  let ana, sol, ruta

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const guardadas = async () => (await ana('get', ruta)).body.coordenadas

  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('sol@ejemplo.test', 'x', 'Sol') RETURNING id, nombre`,
    )
    ;[ana, sol] = ['Ana', 'Sol'].map((nombre) => cliente(rows.find((fila) => fila.nombre === nombre).id))
    const datos = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
    ruta = `/viajes/${(await ana('post', '/viajes', datos)).body.viaje.id}/coordenadas`
  })
  afterAll(() => pool.end())

  it('lo que se coloca a mano manda sobre lo que encuentra el buscador', async () => {
    expect((await ana('put', ruta, { ...torre, lat: null, lng: null })).body.sitio).toEqual({ ...torre, lat: null, lng: null })
    await ana('put', ruta, torre)
    expect((await guardadas())[0].lat).toBe(null)
    expect((await ana('put', ruta, { ...torre, a_mano: true })).body.sitio).toEqual(torre)
    expect((await ana('put', ruta, { ...torre, lat: 1 })).body.sitio).toEqual(torre)
    expect(await guardadas()).toEqual([torre])
  })

  it('rechaza lo que no es un punto (400)', async () => {
    for (const mal of [{ lat: 91 }, { lng: -181 }, { lat: null }, { lat: '41' }, { texto: '' }]) {
      expect((await ana('put', ruta, { ...torre, ...mal })).status).toBe(400)
    }
  })

  it('nadie de fuera las ve ni las cambia (404)', async () => {
    expect((await sol('get', ruta)).status).toBe(404)
    expect((await sol('put', ruta, torre)).status).toBe(404)
  })
})
