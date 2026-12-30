import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

describe.skipIf(!process.env.DATABASE_URL)('estados', () => {
  const app = createApp()
  let ana, luz, eva, ids, viaje

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const poner = (quien, estado) => quien('put', `${viaje}/estado`, { estado })
  const estadoDe = async (nombre) =>
    (await ana('get', viaje)).body.viaje.participantes.find((persona) => persona.nombre === nombre).estado

  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('luz@ejemplo.test', 'x', 'Luz'), ('eva@ejemplo.test', 'x', 'Eva') RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, luz, eva] = ['Ana', 'Luz', 'Eva'].map((nombre) => cliente(ids[nombre]))
    const datos = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-17' }
    viaje = `/viajes/${(await ana('post', '/viajes', datos)).body.viaje.id}`
    await luz('post', '/viajes/unirse', { codigo: (await ana('get', viaje)).body.viaje.codigo_invitacion })
  })
  afterAll(() => pool.end())

  it('cada cual se pone el suyo, lo cambia y se lo quita', async () => {
    expect(await estadoDe('Luz')).toBeNull()
    expect((await poner(luz, 'ojeras')).status).toBe(204)
    await poner(luz, 'resaca')
    expect([await estadoDe('Luz'), await estadoDe('Ana')]).toEqual(['resaca', null])
    expect((await poner(luz, null)).status).toBe(204)
    expect(await estadoDe('Luz')).toBeNull()
  })

  it('no se le puede poner a otra persona', async () => {
    expect((await ana('put', `${viaje}/estado/${ids.Luz}`, { estado: 'ojeras' })).status).toBe(404)
    await ana('put', `${viaje}/estado`, { estado: 'ojeras', usuaria_id: ids.Luz })
    expect([await estadoDe('Luz'), await estadoDe('Ana')]).toEqual([null, 'ojeras'])
  })

  it('se pasa al día siguiente, y va también en los gritos', async () => {
    await poner(ana, 'mosqueo')
    await ana('post', `${viaje}/gritos`, { texto: '¡La cuenta!' })
    expect((await luz('get', '/gritos')).body.gritos[0].autora.estado).toBe('mosqueo')
    await pool.query(`UPDATE estados SET created_at = now() - interval '25 hours'`)
    expect(await estadoDe('Ana')).toBeNull()
    expect((await luz('get', '/gritos')).body.gritos[0].autora.estado).toBeNull()
  })

  it('solo en los viajes propios, y solo lo que existe', async () => {
    expect((await poner(eva, 'ojeras')).status).toBe(404)
    for (const malo of ['toString', 'feo', undefined, 3]) expect((await poner(ana, malo)).status).toBe(400)
  })
})
