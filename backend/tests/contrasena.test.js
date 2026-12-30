import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { createApp } from '../src/app.js'
import { cartero, componer } from '../src/correo.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)
const vieja = 'contraseña-vieja'
const nueva = 'contraseña-nueva'

describe('componer', () => {
  it('escapa el texto y pone el enlace en las dos versiones', () => {
    const { texto, html } = componer({ para: 'a@b.test', asunto: 'x', parrafos: ['<b>Hola</b>'], boton: { texto: 'Ir', enlace: 'https://x.test/a#b' } })
    expect(html).toContain('&lt;b&gt;Hola')
    expect(html).toContain('href="https://x.test/a#b"')
    expect(texto).toContain('Ir: https://x.test/a#b')
  })
})

describe.skipIf(!hayBaseDeDatos)('contraseña y nombre', () => {
  let app, id, cartas
  const con = (peticion, version = 0) => peticion.set('Authorization', `Bearer ${firmarToken(id, version)}`)
  const entrar = (password) => request(app).post('/auth/login').send({ email: 'ana@ejemplo.test', password })
  const yo = (token) => request(app).get('/auth/yo').set('Authorization', `Bearer ${token}`)
  const pedirEnlace = (email = 'ANA@ejemplo.test ') => request(app).post('/auth/recuperar').send({ email })
  const restablecer = (codigo, password = nueva) => request(app).post('/auth/restablecer').send({ codigo, password })
  const codigoDe = (carta) => carta.texto.match(/\/restablecer#([\w-]+)/)[1]
  const recibir = async (cuantas = 1) => {
    await vi.waitFor(() => expect(cartas).toHaveLength(cuantas), { timeout: 8000 })
    return cartas.at(-1)
  }

  beforeEach(async () => {
    app = createApp({ auth: { maxIntentosLogin: 100, maxIntentosBorrar: 3, maxRecuperar: 100 } })
    cartas = []
    cartero.enviar = async (carta) => void cartas.push(carta)
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      "INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', $1, 'Ana') RETURNING id",
      [await bcrypt.hash(vieja, 4)],
    )
    id = rows[0].id
  })

  afterAll(async () => {
    await pool.end()
  })

  it('el enlace del correo cambia la contraseña, inicia sesión y cierra las demás', async () => {
    const antes = (await entrar(vieja)).body.token
    await pool.query("INSERT INTO suscripciones (usuaria_id, endpoint, p256dh, auth) VALUES ($1, 'https://x.test/1', 'a', 'b')", [id])
    expect((await pedirEnlace()).status).toBe(202)
    const carta = await recibir()
    expect(carta.para).toBe('ana@ejemplo.test')

    const res = await restablecer(codigoDe(carta))
    expect(res.status).toBe(200)
    expect(res.body.usuaria).toMatchObject({ nombre: 'Ana' })
    expect(res.body.usuaria).not.toHaveProperty('password_hash')
    expect((await yo(res.body.token)).status).toBe(200)
    expect((await yo(antes)).status).toBe(401)
    expect((await entrar(vieja)).status).toBe(401)
    const otra = await entrar(nueva)
    expect(otra.status).toBe(200)
    expect((await yo(otra.body.token)).status).toBe(200)
    expect((await pool.query('SELECT 1 FROM suscripciones')).rowCount).toBe(0)
    expect((await recibir(2)).asunto).toBe('Has cambiado tu contraseña')
  })

  it('el enlace solo vale una vez, y no se guarda tal cual', async () => {
    await pedirEnlace()
    const codigo = codigoDe(await recibir())
    const { rows } = await pool.query('SELECT * FROM recuperaciones')
    expect(rows[0].huella.toString()).not.toContain(codigo)
    const [a, b] = await Promise.all([restablecer(codigo), restablecer(codigo)])
    expect([a.status, b.status].sort()).toEqual([200, 410])
    expect((await restablecer(codigo)).status).toBe(410)
  })

  it('caduca, y pedir otro anula el anterior', async () => {
    await pedirEnlace()
    const primero = codigoDe(await recibir())
    await pool.query("UPDATE recuperaciones SET created_at = now() - interval '2 minutes'")
    await pedirEnlace()
    const segundo = codigoDe(await recibir(2))
    expect((await restablecer(primero)).status).toBe(410)
    await pool.query('UPDATE recuperaciones SET caduca_at = now()')
    expect((await restablecer(segundo)).status).toBe(410)
    expect((await entrar(vieja)).status).toBe(200)
  })

  it('contesta igual si el email no tiene cuenta, y no manda más de uno por minuto', async () => {
    const nadie = await pedirEnlace('nadie@ejemplo.test')
    const alguien = await pedirEnlace()
    expect([nadie.status, nadie.body]).toEqual([alguien.status, alguien.body])
    await recibir()
    await pedirEnlace()
    await new Promise((listo) => setTimeout(listo, 1000))
    expect(cartas).toHaveLength(1)
  })

  it('si el correo falla, se puede volver a pedir enseguida', async () => {
    let intentos = 0
    cartero.enviar = async () => {
      intentos++
      throw new Error('fallo')
    }
    await pedirEnlace()
    await vi.waitFor(() => expect(intentos).toBe(1), { timeout: 8000 })
    await vi.waitFor(async () => expect((await pool.query('SELECT 1 FROM recuperaciones')).rowCount).toBe(0), { timeout: 8000 })
  })

  it('limita las peticiones y valida lo que llega', async () => {
    app = createApp({ auth: { maxRecuperar: 1 } })
    expect((await pedirEnlace('no-es-email')).status).toBe(400)
    expect((await pedirEnlace()).status).toBe(429)
    expect((await restablecer('corto')).status).toBe(400)
    expect((await restablecer('a'.repeat(43), 'corta')).status).toBe(400)
    expect((await restablecer('a'.repeat(43))).status).toBe(410)
  })

  it('cambia la contraseña desde el perfil sin perder la sesión', async () => {
    const cambiar = (cuerpo, version) => con(request(app).put('/auth/yo/contrasena'), version).send(cuerpo)
    expect((await cambiar({ actual: 'otra-cosa', password: nueva })).status).toBe(403)
    expect((await cambiar({ actual: vieja, password: 'corta' })).status).toBe(400)
    const res = await cambiar({ actual: vieja, password: nueva })
    expect(res.status).toBe(200)
    expect((await yo(res.body.token)).status).toBe(200)
    expect((await yo(firmarToken(id))).status).toBe(401)
    expect((await entrar(nueva)).status).toBe(200)
    expect((await recibir()).asunto).toBe('Has cambiado tu contraseña')
  })

  it('limita los intentos con la contraseña de ahora (429)', async () => {
    const intento = () => con(request(app).put('/auth/yo/contrasena')).send({ actual: 'mal', password: nueva })
    for (let i = 0; i < 3; i++) expect((await intento()).status).toBe(403)
    expect((await intento()).status).toBe(429)
  })

  it('cambia el nombre', async () => {
    const res = await con(request(app).patch('/auth/yo')).send({ nombre: '  Anita ' })
    expect(res.body.usuaria).toMatchObject({ nombre: 'Anita', email: 'ana@ejemplo.test' })
    expect((await con(request(app).patch('/auth/yo')).send({ nombre: ' ' })).status).toBe(400)
    expect((await request(app).patch('/auth/yo').send({ nombre: 'X' })).status).toBe(401)
  })
})
