import { describe, expect, it } from 'vitest'
import { euros, leerImporte, paraEscribir } from './dinero.js'

describe('dinero', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12.50', 1250],
    ['0,07', 7],
    ['1.200', 120000],
    ['1.234,56 €', 123456],
    ['1,234.56', 123456],
    ['€ 220', 22000],
  ])('lee %s', (texto, centimos) => expect(leerImporte(texto)).toBe(centimos))

  it.each(['', 'doce', '-5', '12,345,6', '1,2,3', '12,3456'])('no acepta «%s»', (texto) =>
    expect(leerImporte(texto)).toBe(null),
  )

  it('lo que escribe se vuelve a leer igual', () => {
    for (const centimos of [1, 99, 1250, 123456789]) expect(leerImporte(paraEscribir(centimos))).toBe(centimos)
  })

  it('de una reserva solo coge euros', () => {
    expect(euros('240,50 €')).toBe(24050)
    expect(euros('£ 100')).toBe(null)
    expect(euros('100')).toBe(null)
    expect(euros(null)).toBe(null)
  })
})
