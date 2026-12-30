import { describe, it, expect, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { errorHandler } from '../src/middlewares/errors.js'

// Como en un servidor al que todavía no se le han puesto las claves de Brevo
vi.mock('../src/correo.js', async (original) => ({ ...(await original()), hayCorreo: false }))

describe('errores 5xx', () => {
  it('sin correo configurado, recuperar la contraseña explica qué pasa', async () => {
    const res = await request(createApp()).post('/auth/recuperar').send({ email: 'ana@ejemplo.test' })
    expect(res.status).toBe(503)
    expect(res.body.error).toMatch(/no podemos mandar correos/)
  })

  it('un fallo inesperado no cuenta nada de lo de dentro', async () => {
    const app = express()
    app.get('/', () => {
      throw Object.assign(new Error('contraseña de la base de datos'), { status: 503 })
    })
    app.use(errorHandler)
    const res = await request(app).get('/')
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'Error interno del servidor' })
  })
})
