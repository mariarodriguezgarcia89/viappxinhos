import { describe, expect, it } from 'vitest'
import { aEuros, deEuros, monedaDelPais, nombreMoneda, ordenarMonedas } from './cambio.js'
import { enMoneda, leerImporte, paraEscribir } from './dinero.js'

describe('otras monedas', () => {
  it('convierte en los dos sentidos, en centésimas', () => {
    expect(aEuros(20000, 10.9653)).toBe(1824)
    expect(deEuros(1824, 10.9653)).toBe(20001)
    expect(aEuros(leerImporte('10.000'), 173.15)).toBe(5775)
  })

  it('sabe la del destino, y ninguna si es el euro', () => {
    expect(monedaDelPais('MA')).toBe('MAD')
    expect(monedaDelPais('GB')).toBe('GBP')
    expect(monedaDelPais('IT')).toBe(null)
    expect(monedaDelPais(undefined)).toBe(null)
  })

  it('pone primero las del viaje, sin repetir', () => {
    const { propias, resto } = ordenarMonedas(['MAD', null, 'EUR', 'MAD', 'USD'])
    expect(propias).toEqual(['MAD', 'USD'])
    expect(resto).not.toContain('MAD')
    expect(resto).not.toContain('EUR')
    expect(resto.every((moneda) => nombreMoneda(moneda).toUpperCase() !== moneda)).toBe(true)
  })

  it('escribe cada una con sus decimales', () => {
    expect(enMoneda(1000000, 'JPY')).toMatch(/^10\.000\s/)
    expect(enMoneda(20000, 'MAD')).toMatch(/^200,00\s/)
    expect(leerImporte(paraEscribir(1000000))).toBe(1000000)
  })
})
