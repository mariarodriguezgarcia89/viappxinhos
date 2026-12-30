import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { borrarCuenta } from '../src/auth/borrarCuenta.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const datosViaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
const cena = { pregunta: '¿Dónde cenamos?', opciones: ['Francesinha', 'Bacalao', 'Pizza'] }

describe.skipIf(!process.env.DATABASE_URL)('votaciones, tareas y equipaje asignado', () => {
  const app = createApp()
  let ids, ana, eva, sol, ruta, deSol

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const avisosDe = async (quien) => (await quien('get', '/avisos')).body.avisos.map((a) => a.tipo).reverse()

  // Ana y Eva van juntas; Sol no está en el viaje y tiene el suyo.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('eva@ejemplo.test', 'x', 'Eva'), ('sol@ejemplo.test', 'x', 'Sol') RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, sol] = ['Ana', 'Eva', 'Sol'].map((nombre) => cliente(ids[nombre]))
    ruta = `/viajes/${(await ana('post', '/viajes', datosViaje)).body.viaje.id}`
    deSol = `/viajes/${(await sol('post', '/viajes', datosViaje)).body.viaje.id}`
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [ruta.slice(8), ids.Eva])
  })
  afterAll(() => pool.end())

  it('se vota, se cambia el voto y se cierra', async () => {
    const alta = await ana('post', `${ruta}/votaciones`, cena)
    expect(alta.status).toBe(201)
    const { id, opciones } = alta.body.votacion
    expect(alta.body.votacion).toMatchObject({ pregunta: cena.pregunta, varias: false, cerrada: false })
    expect(opciones.map((o) => [o.texto, o.votos])).toEqual(cena.opciones.map((texto) => [texto, []]))
    const [a, b] = opciones.map((o) => o.id)
    const voto = (quien, ...elegidas) => quien('put', `${ruta}/votaciones/${id}/voto`, { opciones: elegidas })
    const votos = (res) => res.body.votacion.opciones.map((o) => o.votos)

    await voto(ana, a)
    expect(votos(await voto(eva, a))).toEqual([[ids.Ana, ids.Eva], [], []])
    expect(votos(await voto(eva, b))).toEqual([[ids.Ana], [ids.Eva], []])
    expect((await voto(eva, a, b)).status).toBe(400)
    expect((await voto(eva, id)).status).toBe(400)
    // Dos toques a la vez dejan un solo voto
    await Promise.all([voto(eva, a), voto(eva, b)])
    const { votaciones } = (await ana('get', `${ruta}/votaciones`)).body
    expect(votaciones[0].opciones.flatMap((o) => o.votos).filter((quien) => quien === ids.Eva)).toHaveLength(1)
    expect(votos(await voto(eva))).toEqual([[ids.Ana], [], []])

    expect((await ana('patch', `${ruta}/votaciones/${id}`, { cerrada: true })).body.votacion.cerrada).toBe(true)
    expect((await voto(eva, a)).status).toBe(409)
    await ana('patch', `${ruta}/votaciones/${id}`, { cerrada: false })
    expect((await voto(eva, a)).status).toBe(200)
    expect((await ana('delete', `${ruta}/votaciones/${id}`)).status).toBe(204)
    expect(await avisosDe(eva)).toEqual(['votacion_nueva', 'votacion_cerrada', 'votacion_borrada'])
    expect(await avisosDe(ana)).toEqual([])
  })

  it('con varias se puede elegir más de una', async () => {
    const { id, opciones } = (await ana('post', `${ruta}/votaciones`, { ...cena, varias: true })).body.votacion
    const elegidas = opciones.slice(1).map((o) => o.id)
    const res = await eva('put', `${ruta}/votaciones/${id}/voto`, { opciones: elegidas })
    expect(res.body.votacion.opciones.map((o) => o.votos.length)).toEqual([0, 1, 1])
    await borrarCuenta(ids.Eva)
    const { votaciones } = (await ana('get', `${ruta}/votaciones`)).body
    expect(votaciones[0].opciones.flatMap((o) => o.votos)).toEqual([])
  })

  it('se corrige una votación sin perder los votos', async () => {
    const { id, opciones } = (await ana('post', `${ruta}/votaciones`, cena)).body.votacion
    const camino = `${ruta}/votaciones/${id}`
    await eva('put', `${camino}/voto`, { opciones: [opciones[0].id] })
    const mismas = opciones.map((o) => ({ id: o.id, texto: o.texto }))
    const nuevas = [{ ...mismas[0], texto: 'Corregida' }, ...mismas.slice(1), { texto: 'Otra más' }]

    expect((await ana('put', camino, { pregunta: cena.pregunta, opciones: mismas })).status).toBe(200)
    const res = await ana('put', camino, { pregunta: 'Bien escrita', opciones: nuevas })
    expect(res.status).toBe(200)
    expect(res.body.votacion.pregunta).toBe('Bien escrita')
    expect(res.body.votacion.opciones.map((o) => [o.texto, o.votos])).toEqual(
      nuevas.map((o, i) => [o.texto, i === 0 ? [ids.Eva] : []]),
    )
    expect(await avisosDe(eva)).toEqual(['votacion_nueva', 'votacion_cambiada'])

    const cambiar = (cambio, quien = ana) => quien('put', camino, { pregunta: 'Otra', opciones: mismas, ...cambio })
    expect((await cambiar({ opciones: mismas.map((o) => ({ ...o, texto: 'Igual' })) })).status).toBe(400)
    expect((await cambiar({})).status).toBe(409) // falta la que se acaba de añadir
    expect((await cambiar({}, sol)).status).toBe(404)
    await ana('patch', camino, { cerrada: true })
    expect((await cambiar({})).status).toBe(409)
  })

  it('se corrige el texto de una tarea y sigue como estaba', async () => {
    const { id } = (await ana('post', `${ruta}/tareas`, { texto: 'Conprar entradas' })).body.elemento
    const camino = `${ruta}/tareas/${id}`
    await ana('patch', camino, { hecho: true })
    await ana('put', `${camino}/responsable`, { responsable: ids.Eva })
    const res = await eva('patch', camino, { texto: ' Comprar entradas ' })
    expect(res.body.elemento).toMatchObject({ texto: 'Comprar entradas', hecho: true, responsable: ids.Eva })
    expect(await avisosDe(ana)).toEqual([])
    for (const malo of [{}, { texto: ' ' }, { texto: 'a'.repeat(121) }, { texto: 'a', hecho: true }]) {
      expect((await ana('patch', camino, malo)).status).toBe(400)
    }
    expect((await sol('patch', camino, { texto: 'No' })).status).toBe(404)
  })

  it('una votación necesita pregunta y de 2 a 10 opciones distintas (400)', async () => {
    for (const [cambio, campo] of [
      [{ pregunta: ' ' }, 'pregunta'],
      [{ opciones: ['Una'] }, 'opciones'],
      [{ opciones: ['Pizza', ' pizza '] }, 'opciones'],
      [{ opciones: Array.from({ length: 11 }, (_, i) => `${i}`) }, 'opciones'],
    ]) {
      const res = await ana('post', `${ruta}/votaciones`, { ...cena, ...cambio })
      expect(res.status).toBe(400)
      expect(res.body.detalles.map((d) => d.campo)).toEqual([campo])
    }
  })

  it.each(['tareas', 'equipaje'])('%s: se asigna a alguien y solo se avisa a esa persona', async (lista) => {
    const { elemento } = (await ana('post', `${ruta}/${lista}`, { texto: 'Botiquín' })).body
    expect(elemento).toMatchObject({ texto: 'Botiquín', hecho: false, responsable: null })
    const camino = `${ruta}/${lista}/${elemento.id}/responsable`
    const asignar = (quien, responsable) => quien('put', camino, { responsable })
    expect((await asignar(ana, ids.Eva)).body.elemento.responsable).toBe(ids.Eva)
    await asignar(ana, ids.Eva)
    const [nuevo, asignado] = lista === 'tareas' ? ['tarea_nueva', 'tarea_asignada'] : ['equipaje_nuevo', 'equipaje_asignado']
    expect(await avisosDe(eva)).toEqual([nuevo, asignado])
    await asignar(eva, ids.Eva)
    expect(await avisosDe(ana)).toEqual([])

    expect((await asignar(ana, ids.Sol)).status).toBe(400)
    expect((await asignar(ana, 'x')).status).toBe(400)
    expect((await asignar(sol, ids.Sol)).status).toBe(404)
    expect((await sol('put', `${deSol}/${lista}/${elemento.id}/responsable`, { responsable: ids.Sol })).status).toBe(404)

    expect((await ana('patch', `${ruta}/${lista}/${elemento.id}`, { hecho: true })).body.elemento.hecho).toBe(true)
    await borrarCuenta(ids.Eva)
    expect((await ana('get', `${ruta}/${lista}`)).body[lista][0].responsable).toBe(null)
    expect((await asignar(ana, null)).status).toBe(200)
  })

  it('nadie de fuera ve ni toca las votaciones y tareas', async () => {
    const { id, opciones } = (await ana('post', `${ruta}/votaciones`, cena)).body.votacion
    const tarea = (await ana('post', `${ruta}/tareas`, { texto: 'Entradas' })).body.elemento.id
    for (const base of [ruta, deSol]) {
      for (const [metodo, camino, cuerpo] of [
        ['put', `votaciones/${id}/voto`, { opciones: [opciones[0].id] }],
        ['patch', `votaciones/${id}`, { cerrada: true }],
        ['delete', `votaciones/${id}`],
        ['patch', `tareas/${tarea}`, { hecho: true }],
        ['delete', `tareas/${tarea}`],
      ]) {
        expect((await sol(metodo, `${base}/${camino}`, cuerpo)).status).toBe(404)
      }
    }
    expect((await sol('get', `${ruta}/votaciones`)).status).toBe(404)
    expect((await ana('get', `${ruta}/tareas`)).body.tareas).toHaveLength(1)
  })
})
