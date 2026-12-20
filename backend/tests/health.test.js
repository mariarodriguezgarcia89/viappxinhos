import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('GET /health', () => {
  it('responde 200 con status ok', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })
})

describe('rutas desconocidas', () => {
  it('responden 404 con un mensaje JSON', async () => {
    const res = await request(app).get('/no-existe')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })
})

describe('JSON mal formado', () => {
  it('responde 400 sin stack trace', async () => {
    const res = await request(app)
      .post('/health')
      .set('Content-Type', 'application/json')
      .send('{malformado')
    expect(res.status).toBe(400)
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/)
  })
})
