import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { borrarCuenta } from '../src/auth/borrarCuenta.js'
import { firmarToken } from '../src/auth/tokens.js'
import { pool } from '../src/db.js'

const PDF = Buffer.from('%PDF-1.7 inventado')

describe.skipIf(!process.env.DATABASE_URL)('documentos', () => {
  const app = createApp()
  let ids, ana, eva, sol, ruta

  const cliente = (id) => (metodo, camino) =>
    request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
  const subir = (quien, { archivo = PDF, camino = ruta, ...datos } = {}) => {
    const peticion = quien('post', camino)
    for (const [campo, valor] of Object.entries({ clase: 'entrada', nombre: 'Livraría Lello', solo_yo: 'no', ...datos })) {
      peticion.field(campo, valor)
    }
    return archivo ? peticion.attach('archivo', archivo, 'x.pdf') : peticion
  }

  // Ana y Eva van juntas; Sol no está en el viaje.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('eva@ejemplo.test', 'x', 'Eva'), ('sol@ejemplo.test', 'x', 'Sol') RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, sol] = ['Ana', 'Eva', 'Sol'].map((nombre) => cliente(ids[nombre]))
    const viaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
    const { id } = (await ana('post', '/viajes').send(viaje)).body.viaje
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [id, ids.Eva])
    ruta = `/viajes/${id}/documentos`
  })
  afterAll(() => pool.end())

  it('los comparte el grupo, con aviso, y nadie más los ve', async () => {
    const alta = await subir(ana)
    expect(alta.status).toBe(201)
    const { documento } = alta.body
    expect(documento).toEqual({ id: documento.id, clase: 'entrada', nombre: 'Livraría Lello', solo_yo: false })
    expect((await eva('get', ruta)).body.documentos).toEqual([documento])
    const visto = await eva('get', `${ruta}/${documento.id}`)
    expect(visto.headers['content-type']).toBe('application/pdf')
    expect(Buffer.compare(visto.body, PDF)).toBe(0)
    expect((await eva('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'documento_nuevo', detalle: 'Livraría Lello' }])

    for (const camino of [ruta, `${ruta}/${documento.id}`]) expect((await sol('get', camino)).status).toBe(404)
    expect((await subir(sol)).status).toBe(404)
    expect((await sol('delete', `${ruta}/${documento.id}`)).status).toBe(404)
    // Ni desde un viaje propio
    const datos = { nombre: 'Roma', destino: 'Roma', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
    const suyo = (await sol('post', '/viajes').send(datos)).body.viaje
    expect((await sol('get', `/viajes/${suyo.id}/documentos/${documento.id}`)).status).toBe(404)

    expect((await eva('delete', `${ruta}/${documento.id}`)).status).toBe(204)
    expect((await ana('get', ruta)).body.documentos).toEqual([])
  })

  it('se corrige el nombre, y lo de una persona se puede compartir', async () => {
    const cambiar = (quien, { id }, cuerpo) =>
      quien('put', `${ruta}/${id}`).send({ clase: 'otro', nombre: 'Bien puesto', ...cuerpo })
    const { documento: suyo } = (await subir(ana, { solo_yo: 'si' })).body
    expect((await cambiar(eva, suyo)).status).toBe(404)
    expect((await cambiar(ana, suyo)).body.documento).toEqual({ id: suyo.id, clase: 'otro', nombre: 'Bien puesto', solo_yo: true })
    expect((await eva('get', '/avisos')).body.avisos).toEqual([])
    expect((await cambiar(ana, suyo, { compartir: true })).body.documento.solo_yo).toBe(false)
    expect((await eva('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'documento_nuevo', detalle: 'Bien puesto' }])
    expect((await cambiar(eva, suyo, { nombre: 'De Eva' })).body.documento).toMatchObject({ nombre: 'De Eva', solo_yo: false })
    expect((await cambiar(eva, suyo, { nombre: ' ' })).status).toBe(400)
    expect((await cambiar(sol, suyo)).status).toBe(404)
  })

  it('los que son solo para quien los sube no los ve ni el grupo', async () => {
    const { documento } = (await subir(ana, { clase: 'seguro', nombre: 'Seguro', solo_yo: 'si' })).body
    expect(documento.solo_yo).toBe(true)
    expect((await ana('get', ruta)).body.documentos).toEqual([documento])
    expect((await ana('get', `${ruta}/${documento.id}`)).status).toBe(200)
    expect((await eva('get', ruta)).body.documentos).toEqual([])
    expect((await eva('get', '/avisos')).body.avisos).toEqual([])
    expect((await eva('get', `${ruta}/${documento.id}`)).status).toBe(404)
    expect((await eva('delete', `${ruta}/${documento.id}`)).status).toBe(404)
    await subir(ana)
    await borrarCuenta(ids.Ana)
    const { rows } = await pool.query('SELECT nombre FROM documentos')
    expect(rows).toEqual([{ nombre: 'Livraría Lello' }])
  })

  it('rechaza lo que no vale', async () => {
    const campos = async (cambios) => {
      const res = await subir(ana, cambios)
      expect(res.status).toBe(400)
      return res.body.detalles?.map((d) => d.campo)
    }
    expect(await campos({ nombre: ' ' })).toEqual(['nombre'])
    expect(await campos({ clase: 'dni' })).toEqual(['clase'])
    expect(await campos({ solo_yo: 'quizá' })).toEqual(['solo_yo'])
    await campos({ archivo: Buffer.from('<html>') })
    await campos({ archivo: null })
    expect((await ana('post', ruta).send({ nombre: 'x' })).status).toBe(400)
    const grande = Buffer.concat([PDF, Buffer.alloc(4.3 * 1024 * 1024)])
    expect((await subir(ana, { archivo: grande })).status).toBe(413)
  })

  it('no caben más de 20 por viaje', async () => {
    await pool.query(
      `INSERT INTO documentos (viaje_id, clase, nombre, tipo, datos)
       SELECT id, 'otro', 'x', 'application/pdf', '' FROM viajes, generate_series(1, 20)`,
    )
    expect((await subir(ana)).status).toBe(400)
  })
})
