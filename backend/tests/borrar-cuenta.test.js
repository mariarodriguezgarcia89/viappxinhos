import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)
const password = 'contraseña-segura'

describe.skipIf(!hayBaseDeDatos)('DELETE /auth/yo', () => {
  let app, ids

  const borrar = (quien, cuerpo = { password }) =>
    request(app).delete('/auth/yo').set('Authorization', `Bearer ${firmarToken(ids[quien])}`).send(cuerpo)
  const roles = async (viaje) => {
    const { rows } = await pool.query(
      `SELECT u.nombre, p.rol FROM participantes p JOIN usuarias u ON u.id = p.usuaria_id
       WHERE viaje_id = $1 ORDER BY p.unida_at`,
      [ids[viaje]],
    )
    return rows.map(({ nombre, rol }) => [nombre, rol])
  }

  // Lisboa: lo creó Ana, luego entraron Luz y Eva. Roma: solo Ana. París: lo creó Luz y va Ana.
  beforeEach(async () => {
    app = createApp({ auth: { maxIntentosBorrar: 3 } })
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `WITH u AS (
         INSERT INTO usuarias (email, password_hash, nombre)
         SELECT lower(n) || '@ejemplo.test', $1, n FROM unnest(ARRAY['Ana', 'Luz', 'Eva']) n
         RETURNING id, nombre
       ), v AS (
         INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, codigo_invitacion, creada_por)
         SELECT d.viaje, d.viaje, '2027-05-14', '2027-05-17', d.viaje, u.id
         FROM (VALUES ('Lisboa', 'Ana'), ('Roma', 'Ana'), ('París', 'Luz')) d(viaje, quien)
         JOIN u ON u.nombre = d.quien
         RETURNING id, nombre
       ), p AS (
         INSERT INTO participantes (viaje_id, usuaria_id, rol, unida_at)
         SELECT v.id, u.id, d.rol::rol_participante, d.dia::timestamptz
         FROM (VALUES ('Lisboa', 'Ana', 'creadora', '2026-01-01'), ('Lisboa', 'Eva', 'participante', '2026-01-03'),
                      ('Lisboa', 'Luz', 'participante', '2026-01-02'), ('Roma', 'Ana', 'creadora', '2026-01-01'),
                      ('París', 'Luz', 'creadora', '2026-01-05'), ('París', 'Ana', 'participante', '2026-01-01')
              ) d(viaje, quien, rol, dia)
         JOIN u ON u.nombre = d.quien JOIN v ON v.nombre = d.viaje
       )
       SELECT * FROM u UNION ALL SELECT * FROM v`,
      [await bcrypt.hash(password, 4)],
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    await pool.query("INSERT INTO equipaje_items (viaje_id, texto, creada_por) VALUES ($1, 'Secador', $2)", [
      ids.Lisboa,
      ids.Ana,
    ])
  })

  afterAll(async () => {
    await pool.end()
  })

  it('borra la cuenta y sus viajes en solitario, y conserva los compartidos', async () => {
    expect((await borrar('Ana')).status).toBe(204)

    const viajes = await pool.query('SELECT nombre, creada_por FROM viajes ORDER BY nombre')
    expect(viajes.rows).toEqual([
      { nombre: 'Lisboa', creada_por: null },
      { nombre: 'París', creada_por: ids.Luz },
    ])
    // Lisboa pasa a Luz, que entró antes que Eva; París sigue como estaba.
    expect(await roles('Lisboa')).toEqual([['Luz', 'creadora'], ['Eva', 'participante']])
    expect(await roles('París')).toEqual([['Luz', 'creadora']])
    expect((await pool.query('SELECT texto, creada_por FROM equipaje_items')).rows).toEqual([
      { texto: 'Secador', creada_por: null },
    ])
  })

  it('la sesión y el acceso dejan de servir', async () => {
    await borrar('Ana')
    const conSesion = (ruta) => request(app).get(ruta).set('Authorization', `Bearer ${firmarToken(ids.Ana)}`)
    expect((await conSesion('/auth/yo')).status).toBe(401)
    expect((await conSesion(`/viajes/${ids.Lisboa}`)).status).toBe(404)
    expect((await borrar('Ana')).status).toBe(401)
    const login = await request(app).post('/auth/login').send({ email: 'ana@ejemplo.test', password })
    expect(login.status).toBe(401)
  })

  it('si dos personas de un viaje se borran a la vez, no queda ningún viaje suelto', async () => {
    const respuestas = await Promise.all(['Ana', 'Luz', 'Eva'].map((quien) => borrar(quien)))
    expect(respuestas.map((r) => r.status)).toEqual([204, 204, 204])
    expect((await pool.query('SELECT id FROM viajes')).rows).toEqual([])
  })

  it('sin la contraseña correcta no borra nada, y limita los intentos', async () => {
    expect((await request(app).delete('/auth/yo').send({ password })).status).toBe(401)
    expect((await borrar('Ana', {})).status).toBe(400)
    expect((await borrar('Ana', { password: 'otra-cosa' })).status).toBe(403)
    expect((await borrar('Ana', { password: 'otra-cosa' })).status).toBe(403)
    expect((await borrar('Ana')).status).toBe(429)
    expect((await pool.query('SELECT id FROM usuarias')).rowCount).toBe(3)
    expect((await pool.query('SELECT id FROM viajes')).rowCount).toBe(3)
  })
})
