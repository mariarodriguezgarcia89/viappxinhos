import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deMas, gastosConSuParte, porCabeza, reservasQueCambian } from './baja.js'

const [ana, eva, luz] = ['ana', 'eva', 'luz'].map((id) => ({ id, nombre: id }))
const viaje = { participantes: [ana, eva, luz], bajas: [] }
const gasto = (id, centimos, entre, resto) => ({ id, concepto: id, centimos, entre, reserva_id: null, ...resto })

describe('si alguien se baja del viaje', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2027-01-10T12:00:00') }))
  afterEach(() => vi.useRealTimers())

  const alojamientos = [
    { id: 'h1', nombre: 'Hotel', cancelar_hasta: '2027-01-09' },
    { id: 'h2', nombre: 'Piso', cancelar_hasta: '2027-01-10', reservado_por: 'eva' },
  ]
  const transportes = [
    { id: 't1', tipo: 'tren', origen: 'Vigo', destino: 'Oporto', viajeros: ['ana', 'eva'] },
    { id: 't2', tipo: 'avion', origen: 'Vigo', destino: 'Roma', viajeros: ['ana'] },
  ]

  it('enseña antes lo que aún se cancela gratis, y solo los transportes en los que va', () => {
    const reservas = reservasQueCambian({ viaje, persona: eva, alojamientos, transportes })
    expect(reservas.map(({ id, plazo }) => [id, plazo])).toEqual([
      ['h2', 'a-tiempo'],
      ['h1', 'tarde'],
      ['t1', 'sin-fecha'],
    ])
  })

  it('si ya se ha bajado, los transportes son en los que iba', () => {
    const sinEva = { participantes: [ana, luz], bajas: [{ ...eva, transportes: ['t2'] }] }
    const reservas = reservasQueCambian({ viaje: sinEva, persona: eva, alojamientos: [], transportes })
    expect(reservas.map(({ id }) => id)).toEqual(['t2'])
  })

  it('reparte su parte entre quienes estaban en cada gasto', () => {
    const suyos = gastosConSuParte(
      [
        gasto('cena', 6000, ['ana', 'eva', 'luz']),
        gasto('taxi', 1000, ['ana', 'eva']),
        gasto('maleta', 500, ['eva']),
        gasto('museo', 900, ['ana', 'luz']),
        gasto('pago', 700, ['eva'], { es_pago: true }),
      ],
      eva,
    )
    expect(suyos.map(({ id, parte, resto }) => [id, parte, resto.length])).toEqual([
      ['cena', 2000, 2],
      ['taxi', 500, 1],
      ['maleta', 500, 0],
    ])
    expect(deMas(suyos)).toEqual({ menos: 1000, mas: 1500 })
    expect(deMas(suyos.slice(0, 1))).toEqual({ menos: 1000, mas: 1000 })
    expect(deMas([])).toEqual({ menos: 0, mas: 0 })
  })

  it('dice a cuánto sale por cabeza lo que no está en los gastos', () => {
    const con = [
      { id: 'a', nombre: 'Hotel', precio: '300 €' },
      { id: 'b', nombre: 'Piso', precio: '90 €' },
      { id: 'c', nombre: 'Hostal', precio: '80 USD' },
    ]
    const gastos = [gasto('piso', 9000, ['ana'], { reserva_id: 'b' })]
    expect(porCabeza({ viaje, gastos, alojamientos: con })).toEqual([{ id: 'a', nombre: 'Hotel', antes: 10000, ahora: 15000 }])
  })
})
