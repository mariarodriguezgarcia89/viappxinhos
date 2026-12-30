import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { borrarCuenta } from '../src/auth/borrarCuenta.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const datosViaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
const RESERVA = '3f0e8a52-6f0d-4c0b-9d0e-1f2a3b4c5d6e'

describe.skipIf(!process.env.DATABASE_URL)('gastos', () => {
  const app = createApp()
  let ids, ana, eva, sol, ruta, cena

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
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
    const { viaje } = (await ana('post', '/viajes', datosViaje)).body
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [viaje.id, ids.Eva])
    ruta = `/viajes/${viaje.id}/gastos`
    cena = {
      concepto: 'Cena',
      centimos: 5000,
      categoria: 'comida',
      fecha: '2027-02-12',
      pagado_por: ids.Ana,
      entre: [ids.Ana, ids.Eva],
    }
  })
  afterAll(() => pool.end())

  it('calcula total, parte y deudas, y un pago las salda', async () => {
    const alta = await ana('post', ruta, cena)
    expect(alta.status).toBe(201)
    expect(alta.body.gasto).toMatchObject({ ...cena, es_pago: false, reserva_id: null })
    const { body } = await eva('get', ruta)
    expect(body).toMatchObject({
      total: 5000,
      mi_parte: 2500,
      saldos: { [ids.Ana]: 2500, [ids.Eva]: -2500 },
      deudas: [{ de: ids.Eva, a: ids.Ana, centimos: 2500 }],
    })

    const pago = await eva('post', `${ruta}/pagos`, { ...body.deudas[0], fecha: '2027-02-13' })
    expect(pago.status).toBe(201)
    const despues = (await ana('get', ruta)).body
    expect(despues).toMatchObject({ total: 5000, mi_parte: 2500, deudas: [] })
    // Un pago no se edita como si fuera un gasto, pero sí se borra
    expect((await ana('put', `${ruta}/${pago.body.gasto.id}`, cena)).status).toBe(404)
    const cambiarPago = (quien, cambio) =>
      quien('put', `${ruta}/pagos/${pago.body.gasto.id}`, { centimos: 1000, fecha: '2027-02-14', ...cambio })
    expect((await cambiarPago(ana)).body.gasto).toMatchObject({ centimos: 1000, fecha: '2027-02-14', es_pago: true })
    expect((await ana('get', ruta)).body.deudas).toEqual([{ de: ids.Eva, a: ids.Ana, centimos: 1500 }])
    expect((await cambiarPago(ana, { centimos: 0 })).status).toBe(400)
    expect((await cambiarPago(sol)).status).toBe(404)
    expect((await ana('delete', `${ruta}/${pago.body.gasto.id}`)).status).toBe(204)
    expect((await ana('get', ruta)).body.deudas).toHaveLength(1)
  })

  it('se cambia, se borra y avisa al resto', async () => {
    const { id } = (await ana('post', ruta, cena)).body.gasto
    expect((await eva('put', `${ruta}/${id}`, { ...cena, centimos: 6000 })).body.gasto.centimos).toBe(6000)
    await eva('put', `${ruta}/${id}`, { ...cena, centimos: 6000 })
    await eva('post', `${ruta}/pagos`, { de: ids.Eva, a: ids.Ana, centimos: 123456, fecha: '2027-02-13' })
    expect((await ana('delete', `${ruta}/${id}`)).status).toBe(204)
    const avisosDe = async (quien) => (await quien('get', '/avisos')).body.avisos.map((a) => [a.tipo, a.detalle])
    const deAna = await avisosDe(ana)
    expect(deAna.map(([tipo]) => tipo)).toEqual(['pago_nuevo', 'gasto_cambiado'])
    expect(deAna[0][1]).toMatch(/^Eva → Ana, 1\.234,56\s€$/)
    expect(await avisosDe(eva)).toEqual([
      ['gasto_borrado', 'Cena'],
      ['gasto_nuevo', 'Cena'],
    ])
  })

  it('rechaza datos que no valen (400)', async () => {
    const campos = async (camino, cuerpo) => {
      const res = await ana('post', camino, cuerpo)
      expect(res.status).toBe(400)
      return res.body.detalles.map((d) => d.campo)
    }
    expect(await campos(ruta, { ...cena, concepto: ' ' })).toEqual(['concepto'])
    for (const centimos of [0, -5, 1.5, null, '5', 1e12]) {
      expect(await campos(ruta, { ...cena, centimos })).toEqual(['centimos'])
    }
    expect(await campos(ruta, { ...cena, entre: [] })).toEqual(['entre'])
    expect(await campos(ruta, { ...cena, entre: [ids.Ana, ids.Sol] })).toEqual(['entre'])
    expect(await campos(ruta, { ...cena, pagado_por: ids.Sol })).toEqual(['pagado_por'])
    const pago = { de: ids.Eva, a: ids.Ana, centimos: 100, fecha: '2027-02-13' }
    expect(await campos(`${ruta}/pagos`, { ...pago, a: ids.Eva })).toEqual(['a'])
    expect(await campos(`${ruta}/pagos`, { ...pago, de: ids.Sol })).toEqual(['de'])
  })

  it('una persona repetida cuenta una vez', async () => {
    const { gasto } = (await ana('post', ruta, { ...cena, entre: [ids.Eva, ids.Eva, ids.Ana] })).body
    expect(gasto.entre).toHaveLength(2)
  })

  it('una reserva solo se apunta una vez (409)', async () => {
    expect((await ana('post', ruta, { ...cena, reserva_id: RESERVA })).status).toBe(201)
    expect((await eva('post', ruta, { ...cena, reserva_id: RESERVA })).status).toBe(409)
  })

  it('guarda lo que se pagó en otra moneda, y las cuentas siguen en euros', async () => {
    const enDirhams = { ...cena, centimos: 1824, moneda: 'MAD', importe: 20000 }
    const { status, body } = await ana('post', ruta, enDirhams)
    expect(status).toBe(201)
    expect(body.gasto).toMatchObject(enDirhams)
    expect((await eva('get', ruta)).body).toMatchObject({ total: 1824, mi_parte: 912 })
    // Más de lo que cabe en un integer: rupias indonesias
    expect((await ana('post', ruta, { ...cena, moneda: 'IDR', importe: 10_000_000_000 })).body.gasto.importe).toBe(1e10)
    const enEuros = await ana('put', `${ruta}/${body.gasto.id}`, cena)
    expect(enEuros.body.gasto).toMatchObject({ centimos: 5000, moneda: null, importe: null })
    for (const mal of [{ moneda: 'MAD' }, { importe: 100 }, { moneda: 'EUR', importe: 100 }, { moneda: 'mad', importe: 100 }, { moneda: 'MAD', importe: 1.5 }]) {
      expect((await ana('post', ruta, { ...cena, ...mal })).status).toBe(400)
    }
  })

  it('nadie de fuera los ve ni los toca', async () => {
    const { id } = (await ana('post', ruta, cena)).body.gasto
    expect((await sol('get', ruta)).status).toBe(404)
    expect((await sol('post', ruta, cena)).status).toBe(404)
    const suyo = (await sol('post', '/viajes', datosViaje)).body.viaje
    const deSol = { ...cena, pagado_por: ids.Sol, entre: [ids.Sol] }
    expect((await sol('put', `/viajes/${suyo.id}/gastos/${id}`, deSol)).status).toBe(404)
    expect((await sol('delete', `/viajes/${suyo.id}/gastos/${id}`)).status).toBe(404)
    expect((await ana('get', ruta)).body.gastos).toHaveLength(1)
  })

  it('si alguien borra su cuenta, las cuentas del resto no cambian', async () => {
    const { id } = (await ana('post', ruta, cena)).body.gasto
    await borrarCuenta(ids.Eva)
    expect((await ana('get', ruta)).body.deudas).toEqual([{ de: ids.Eva, a: ids.Ana, centimos: 2500 }])
    expect((await ana('put', `${ruta}/${id}`, { ...cena, concepto: 'Cena del viernes' })).status).toBe(200)
    expect((await ana('post', ruta, cena)).status).toBe(400)
    const saldar = await ana('post', `${ruta}/pagos`, { de: ids.Eva, a: ids.Ana, centimos: 2500, fecha: '2027-02-13' })
    expect(saldar.status).toBe(201)
    expect((await ana('get', ruta)).body.deudas).toEqual([])
  })
})
