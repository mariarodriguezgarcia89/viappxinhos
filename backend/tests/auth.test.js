import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { PARTES_AVATAR } from '../src/auth/esquemas.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)

const datosRegistro = {
  nombre: 'Ana',
  email: 'Ana@Ejemplo.test',
  password: 'contraseña-segura',
  aceptaPrivacidad: true,
}

describe.skipIf(!hayBaseDeDatos)('autenticación', () => {
  // Límite alto para que los propios tests no choquen con el rate limiting
  const app = createApp({ auth: { maxRegistros: 100, maxIntentosLogin: 100 } })

  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias CASCADE')
  })

  afterAll(async () => {
    await pool.end()
  })

  describe('POST /auth/registro', () => {
    it('crea la cuenta y devuelve usuaria y token', async () => {
      const res = await request(app).post('/auth/registro').send(datosRegistro)
      expect(res.status).toBe(201)
      expect(res.body.token).toEqual(expect.any(String))
      expect(res.body.usuaria).toMatchObject({ nombre: 'Ana', email: 'ana@ejemplo.test' })
      expect(res.body.usuaria).not.toHaveProperty('password_hash')

      const { rows } = await pool.query('SELECT password_hash, privacidad_aceptada_at FROM usuarias')
      expect(rows[0].password_hash).toMatch(/^\$2b\$12\$/)
      expect(rows[0].privacidad_aceptada_at).not.toBeNull()
    })

    it('rechaza un email ya registrado, sin distinguir mayúsculas (409)', async () => {
      await request(app).post('/auth/registro').send(datosRegistro)
      const res = await request(app)
        .post('/auth/registro')
        .send({ ...datosRegistro, email: 'ANA@ejemplo.test' })
      expect(res.status).toBe(409)
    })

    it('valida los datos (400 con detalles por campo)', async () => {
      const res = await request(app)
        .post('/auth/registro')
        .send({ nombre: '', email: 'no-es-email', password: 'corta', aceptaPrivacidad: false })
      expect(res.status).toBe(400)
      const campos = res.body.detalles.map((d) => d.campo)
      expect(campos).toEqual(expect.arrayContaining(['nombre', 'email', 'password', 'aceptaPrivacidad']))
    })
  })

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/auth/registro').send(datosRegistro)
    })

    it('inicia sesión con los datos correctos', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'ana@ejemplo.test', password: datosRegistro.password })
      expect(res.status).toBe(200)
      expect(res.body.token).toEqual(expect.any(String))
      expect(res.body.usuaria).not.toHaveProperty('password_hash')
    })

    it('responde lo mismo con contraseña incorrecta o email inexistente (401)', async () => {
      const malaPassword = await request(app)
        .post('/auth/login')
        .send({ email: 'ana@ejemplo.test', password: 'otra-cosa' })
      const sinCuenta = await request(app)
        .post('/auth/login')
        .send({ email: 'nadie@ejemplo.test', password: 'otra-cosa' })
      expect(malaPassword.status).toBe(401)
      expect(sinCuenta.status).toBe(401)
      expect(malaPassword.body).toEqual(sinCuenta.body)
    })

    it('limita los intentos (429)', async () => {
      const appLimitada = createApp({ auth: { maxIntentosLogin: 2 } })
      const intento = () =>
        request(appLimitada).post('/auth/login').send({ email: 'ana@ejemplo.test', password: 'x' })
      await intento()
      await intento()
      const res = await intento()
      expect(res.status).toBe(429)
    })
  })

  describe('GET /auth/yo', () => {
    it('devuelve la usuaria con un token válido', async () => {
      const { body } = await request(app).post('/auth/registro').send(datosRegistro)
      const res = await request(app).get('/auth/yo').set('Authorization', `Bearer ${body.token}`)
      expect(res.status).toBe(200)
      expect(res.body.usuaria.id).toBe(body.usuaria.id)
    })

    it('rechaza peticiones sin token o con token falso (401)', async () => {
      const sinToken = await request(app).get('/auth/yo')
      const tokenFalso = await request(app).get('/auth/yo').set('Authorization', 'Bearer falso')
      expect(sinToken.status).toBe(401)
      expect(tokenFalso.status).toBe(401)
    })
  })

  describe('PUT /auth/yo/avatar', () => {
    const avatar = Object.fromEntries(PARTES_AVATAR.map((parte) => [parte, 'verde']))
    const guardar = (token, cuerpo) =>
      request(app).put('/auth/yo/avatar').set('Authorization', `Bearer ${token}`).send(cuerpo)

    it('guarda el personaje solo en la cuenta de quien lo envía', async () => {
      const ana = (await request(app).post('/auth/registro').send(datosRegistro)).body
      const eva = (
        await request(app).post('/auth/registro').send({ ...datosRegistro, email: 'eva@ejemplo.test' })
      ).body
      expect(ana.usuaria.avatar).toBeNull()

      const res = await guardar(ana.token, avatar)
      expect(res.status).toBe(200)
      expect(res.body.usuaria.avatar).toEqual(avatar)
      expect(res.body.usuaria).not.toHaveProperty('password_hash')

      const yo = (token) => request(app).get('/auth/yo').set('Authorization', `Bearer ${token}`)
      expect((await yo(ana.token)).body.usuaria.avatar).toEqual(avatar)
      expect((await yo(eva.token)).body.usuaria.avatar).toBeNull()
    })

    it('rechaza piezas que faltan, sobran o no son un nombre (400)', async () => {
      const { token } = (await request(app).post('/auth/registro').send(datosRegistro)).body
      for (const malo of [{}, { ...avatar, otra: 'x' }, { ...avatar, pelo: '<script>' }, { ...avatar, pelo: 3 }]) {
        expect((await guardar(token, malo)).status).toBe(400)
      }
    })

    it('exige sesión (401)', async () => {
      expect((await request(app).put('/auth/yo/avatar').send(avatar)).status).toBe(401)
    })
  })
})
