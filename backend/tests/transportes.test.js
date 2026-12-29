import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { borrarCuenta } from '../src/auth/borrarCuenta.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const datosViaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
const tren = { tipo: 'tren', origen: 'Vigo', destino: 'Oporto', fecha_salida: '2027-02-12', hora_salida: '08:58' }
const PDF = Buffer.from('%PDF-1.7 inventado')

describe.skipIf(!process.env.DATABASE_URL)('transportes', () => {
  const app = createApp()
  let ids, ana, eva, sol, ruta, viaje

  const cliente = (id) => (metodo, camino, cuerpo, tipo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    if (tipo) peticion.set('Content-Type', tipo)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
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
    viaje = (await ana('post', '/viajes', datosViaje)).body.viaje
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [viaje.id, ids.Eva])
    ruta = `/viajes/${viaje.id}/transportes`
  })
  afterAll(() => pool.end())

  it('se añade, se cambia, se borra y avisa al resto', async () => {
    const alta = await ana('post', ruta, { ...tren, viajeros: [ids.Ana, ids.Eva], reservado_por: ids.Ana })
    expect(alta.status).toBe(201)
    expect(alta.body.transporte).toMatchObject({ ...tren, viajeros: [ids.Ana, ids.Eva], billetes: [], numero: null })
    const { id } = alta.body.transporte

    const cambio = await eva('put', `${ruta}/${id}`, { ...tren, numero: '421', viajeros: [ids.Eva] })
    expect(cambio.body.transporte).toMatchObject({ numero: '421', viajeros: [ids.Eva] })
    await eva('put', `${ruta}/${id}`, { ...tren, numero: '421', viajeros: [ids.Eva] })
    expect((await ana('delete', `${ruta}/${id}`)).status).toBe(204)
    expect((await ana('get', ruta)).body.transportes).toEqual([])

    const avisosDe = async (quien) => (await quien('get', '/avisos')).body.avisos.map((a) => [a.tipo, a.detalle])
    expect(await avisosDe(ana)).toEqual([['transporte_cambiado', 'Vigo → Oporto']])
    expect(await avisosDe(eva)).toEqual([
      ['transporte_borrado', 'Vigo → Oporto'],
      ['transporte_nuevo', 'Vigo → Oporto'],
    ])
  })

  it('salen por orden de salida', async () => {
    await ana('post', ruta, { ...tren, origen: 'Oporto', destino: 'Vigo', fecha_salida: '2027-02-14' })
    await ana('post', ruta, { ...tren, hora_salida: '19:00' })
    await ana('post', ruta, tren)
    const { transportes } = (await eva('get', ruta)).body
    expect(transportes.map((t) => [t.fecha_salida, t.hora_salida])).toEqual([
      ['2027-02-12', '08:58'],
      ['2027-02-12', '19:00'],
      ['2027-02-14', '08:58'],
    ])
  })

  it('rechaza datos que no valen (400)', async () => {
    const campos = async (cambios) => {
      const res = await ana('post', ruta, { ...tren, ...cambios })
      expect(res.status).toBe(400)
      return res.body.detalles.map((d) => d.campo)
    }
    expect(await campos({ tipo: 'cohete' })).toEqual(['tipo'])
    expect(await campos({ origen: ' ' })).toEqual(['origen'])
    expect(await campos({ fecha_llegada: '2027-02-11' })).toEqual(['fecha_llegada'])
    expect(await campos({ viajeros: [ids.Sol] })).toEqual(['viajeros'])
    expect(await campos({ reservado_por: ids.Sol })).toEqual(['reservado_por'])
    expect(await campos({ enlace: 'javascript:alert(1)' })).toEqual(['enlace'])
  })

  it('los billetes los ve el grupo y nadie más', async () => {
    const { id } = (await ana('post', ruta, tren)).body.transporte
    const billetes = `${ruta}/${id}/billetes`
    const subida = await ana('post', `${billetes}?de=${ids.Eva}`, PDF, 'application/pdf')
    expect(subida.status).toBe(201)
    const { billete } = subida.body
    expect(billete.de).toBe(ids.Eva)
    expect((await ana('get', ruta)).body.transportes[0].billetes).toEqual([billete])

    const visto = await eva('get', `${billetes}/${billete.id}`)
    expect(visto.headers['content-type']).toBe('application/pdf')
    expect(Buffer.compare(visto.body, PDF)).toBe(0)

    expect((await sol('get', `${billetes}/${billete.id}`)).status).toBe(404)
    expect((await sol('post', billetes, PDF, 'application/pdf')).status).toBe(404)
    // Ni desde un viaje propio, con su transporte o con el ajeno
    const suyo = (await sol('post', '/viajes', datosViaje)).body.viaje
    const deSol = `/viajes/${suyo.id}/transportes`
    const otro = (await sol('post', deSol, tren)).body.transporte
    for (const camino of [`${deSol}/${id}`, `${deSol}/${otro.id}`]) {
      expect((await sol('get', `${camino}/billetes/${billete.id}`)).status).toBe(404)
      expect((await sol('delete', `${camino}/billetes/${billete.id}`)).status).toBe(404)
    }
    expect((await sol('post', `${deSol}/${id}/billetes`, PDF, 'application/pdf')).status).toBe(404)

    expect((await eva('delete', `${billetes}/${billete.id}`)).status).toBe(204)
    expect((await ana('get', ruta)).body.transportes[0].billetes).toEqual([])
  })

  it('solo admite PDF o JPEG, de alguien del grupo y sin pasarse de tamaño', async () => {
    const { id } = (await ana('post', ruta, tren)).body.transporte
    const billetes = `${ruta}/${id}/billetes`
    expect((await ana('post', billetes, Buffer.from('<html>'), 'application/pdf')).status).toBe(400)
    expect((await ana('post', billetes, PDF, 'text/html')).status).toBe(400)
    expect((await ana('post', `${billetes}?de=${ids.Sol}`, PDF, 'application/pdf')).status).toBe(400)
    expect((await ana('post', `${billetes}?de=nadie`, PDF, 'application/pdf')).status).toBe(400)
    const grande = Buffer.concat([PDF, Buffer.alloc(2.1 * 1024 * 1024)])
    expect((await ana('post', billetes, grande, 'application/pdf')).status).toBe(413)
  })

  it('al borrar una cuenta se van sus billetes, no los del grupo', async () => {
    const { id } = (await ana('post', ruta, { ...tren, viajeros: [ids.Ana, ids.Eva] })).body.transporte
    await ana('post', `${ruta}/${id}/billetes?de=${ids.Eva}`, PDF, 'application/pdf')
    const comun = (await ana('post', `${ruta}/${id}/billetes`, PDF, 'application/pdf')).body.billete
    await borrarCuenta(ids.Eva)
    expect((await ana('get', ruta)).body.transportes[0]).toMatchObject({ viajeros: [ids.Ana], billetes: [comun] })
  })
})
