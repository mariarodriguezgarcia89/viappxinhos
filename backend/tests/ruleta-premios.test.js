import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'
import { PREMIOS } from '../src/viajes/esquemas.js'

describe.skipIf(!process.env.DATABASE_URL)('ruleta y premios', () => {
  let app, ana, luz, eva, ids, viaje

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }

  beforeEach(async () => {
    app = createApp({ viajes: { maxTiradas: 4 } })
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('luz@ejemplo.test', 'x', 'Luz'), ('eva@ejemplo.test', 'x', 'Eva') RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, luz, eva] = ['Ana', 'Luz', 'Eva'].map((nombre) => cliente(ids[nombre]))
    const datos = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2026-05-14', fecha_fin: '2026-05-17' }
    viaje = `/viajes/${(await ana('post', '/viajes', datos)).body.viaje.id}`
    await luz('post', '/viajes/unirse', { codigo: (await ana('get', viaje)).body.viaje.codigo_invitacion })
  })
  afterAll(() => pool.end())

  describe('ruleta', () => {
    const girar = (quien, entre, texto = 'conducir') => quien('post', `${viaje}/ruleta`, { texto, entre })

    it('sale alguien de quienes juegan, queda apuntado y se avisa', async () => {
      const { status, body } = await girar(ana, [ids.Ana, ids.Luz])
      expect(status).toBe(201)
      expect([ids.Ana, ids.Luz]).toContain(body.tirada.elegida_id)
      const { tiradas } = (await luz('get', `${viaje}/ruleta`)).body
      expect(tiradas).toMatchObject([{ texto: 'conducir', entre: 2, autora: 'Ana', elegida_id: body.tirada.elegida_id }])
      const nombre = body.tirada.elegida_id === ids.Ana ? 'Ana' : 'Luz'
      const { avisos } = (await luz('get', '/avisos')).body
      expect(avisos).toMatchObject([{ tipo: 'ruleta_girada', detalle: `a ${nombre} le toca conducir` }])
    })

    it('hacen falta dos personas distintas, del viaje, y algo en juego', async () => {
      expect((await girar(ana, [ids.Ana, ids.Ana])).status).toBe(400)
      expect((await girar(ana, [ids.Ana, ids.Luz], ' ')).status).toBe(400)
      expect((await girar(ana, [ids.Ana, ids.Eva])).status).toBe(409)
      expect((await girar(eva, [ids.Ana, ids.Luz])).status).toBe(404)
      expect((await eva('get', `${viaje}/ruleta`)).status).toBe(404)
    })

    it('tiene un límite', async () => {
      const estados = []
      for (let i = 0; i < 5; i += 1) estados.push((await girar(ana, [ids.Ana, ids.Luz])).status)
      expect(estados).toEqual([201, 201, 201, 201, 429])
    })
  })

  describe('premios', () => {
    const votar = (quien, premio, a) => quien('put', `${viaje}/premios/${premio}/voto`, { votada: ids[a] })
    const votarTodo = async (quien, a) => {
      for (const premio of PREMIOS) expect((await votar(quien, premio, a)).status).toBe(204)
    }
    const ver = async (quien) => (await quien('get', `${viaje}/premios`)).body.premios

    it('se vota en secreto y, al abrir, se ve quién gana', async () => {
      await votarTodo(ana, 'Luz')
      await votar(luz, 'queja', 'Ana')
      await votar(luz, 'queja', 'Luz')
      expect(await ver(luz)).toEqual({
        se_vota: true, abiertos: false, votos: { queja: ids.Luz }, han_votado: [ids.Ana], resultados: null,
      })
      expect((await luz('post', `${viaje}/premios/abrir`)).status).toBe(403)
      await votarTodo(luz, 'Ana')
      const { status, body } = await luz('post', `${viaje}/premios/abrir`)
      expect(status).toBe(200)
      expect(body.premios.resultados.queja).toEqual({ ganan: [ids.Ana, ids.Luz].sort(), votos: 1 })
      expect((await ana('get', '/avisos')).body.avisos.map(({ tipo }) => tipo)).toContain('premios_abiertos')
      expect((await votar(ana, 'queja', 'Ana')).status).toBe(409)
    })

    it('si falta gente, los abre quien organiza; abrirlos dos veces no hace nada', async () => {
      expect((await ana('post', `${viaje}/premios/abrir`)).status).toBe(409)
      await votar(luz, 'alma', 'Ana')
      expect((await ana('post', `${viaje}/premios/abrir`)).body.premios.resultados).toEqual({
        alma: { ganan: [ids.Ana], votos: 1 },
      })
      expect((await luz('post', `${viaje}/premios/abrir`)).status).toBe(200)
    })

    it('no antes del último día, ni a quien no está, ni desde fuera', async () => {
      expect((await votar(ana, 'alma', 'Eva')).status).toBe(400)
      expect((await votar(ana, 'inventado', 'Luz')).status).toBe(404)
      expect((await votar(eva, 'alma', 'Luz')).status).toBe(404)
      expect((await eva('get', `${viaje}/premios`)).status).toBe(404)
      expect((await eva('post', `${viaje}/premios/abrir`)).status).toBe(404)
      await pool.query('UPDATE viajes SET fecha_fin = current_date + 3')
      expect((await votar(ana, 'alma', 'Luz')).status).toBe(409)
      expect((await ver(ana)).se_vota).toBe(false)
    })
  })
})
