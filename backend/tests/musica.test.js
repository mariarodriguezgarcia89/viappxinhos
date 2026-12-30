import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { firmarToken } from '../src/auth/tokens.js'
import { pool } from '../src/db.js'

const LISTA = { url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M', titulo: 'Verano' }

describe.skipIf(!process.env.DATABASE_URL)('música', () => {
  const app = createApp()
  let ana, eva, sol, viaje
  const cliente = (id) => (metodo, camino) =>
    request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
  const poner = (quien, musica) => quien('put', `${viaje}/musica`).send({ musica })
  const laDelViaje = async () => (await ana('get', viaje)).body.viaje.musica

  // Ana y Eva van juntas; Sol no está en el viaje.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('eva@ejemplo.test', 'x', 'Eva'), ('sol@ejemplo.test', 'x', 'Sol') RETURNING id, nombre`,
    )
    const ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, sol] = ['Ana', 'Eva', 'Sol'].map((nombre) => cliente(ids[nombre]))
    const datos = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
    const { id } = (await ana('post', '/viajes').send(datos)).body.viaje
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [id, ids.Eva])
    viaje = `/viajes/${id}`
  })
  afterAll(() => pool.end())

  it('la pone cualquiera del grupo, avisa solo si cambia y se puede quitar', async () => {
    expect(await laDelViaje()).toBeNull()
    expect((await poner(eva, LISTA)).body.musica).toEqual(LISTA)
    expect(await laDelViaje()).toEqual(LISTA)
    const { avisos } = (await ana('get', '/avisos')).body
    expect(avisos).toMatchObject([{ tipo: 'musica', detalle: 'Verano' }])
    await ana('post', '/avisos/vistos').send({ ids: [avisos[0].id] })
    await poner(eva, LISTA)
    expect((await poner(eva, null)).body.musica).toBeNull()
    expect((await ana('get', '/avisos')).body.avisos).toEqual([])
    expect(await laDelViaje()).toBeNull()
  })

  it('solo admite listas de Spotify y solo de quien va', async () => {
    const malas = [
      'https://open.spotify.com/track/37i9dQZF1DXcBWIGoYBM5M',
      'https://open.spotify.com.ejemplo.test/playlist/37i9dQZF1DXcBWIGoYBM5M',
      'javascript:alert(1)//open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
      `${LISTA.url}\nx`,
    ]
    for (const url of malas) expect((await poner(ana, { url })).status).toBe(400)
    expect((await ana('put', `${viaje}/musica`).send({})).status).toBe(400)
    expect((await poner(sol, LISTA)).status).toBe(404)
    expect((await poner(ana, { url: LISTA.url })).body.musica).toEqual({ url: LISTA.url, titulo: null })
  })
})
