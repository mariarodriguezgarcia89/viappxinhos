import { describe, expect, it } from 'vitest'
import { colorDe, giroHasta, trozo } from './rueda.js'

describe('ruleta', () => {
  it('se para siempre en quien ha salido, y gira hacia delante', () => {
    for (let total = 2; total <= 13; total += 1) {
      let giro = 0
      for (let i = 0; i < total; i += 1) {
        for (const azar of [0, 0.5, 1]) {
          const nuevo = giroHasta(i, total, giro, azar)
          expect(nuevo - giro).toBeGreaterThan(360 * 5)
          const bajoLaFlecha = (360 - (nuevo % 360)) % 360
          expect(Math.floor(bajoLaFlecha / (360 / total))).toBe(i)
          giro = nuevo
        }
      }
    }
  })
  it('no hay dos trozos vecinos iguales', () => {
    for (let total = 2; total <= 20; total += 1) {
      const colores = Array.from({ length: total }, (_, i) => colorDe(i, total))
      colores.forEach((color, i) => expect(color, `${i} de ${total}`).not.toBe(colores[(i + 1) % total]))
    }
  })
  it('dibuja los trozos', () => {
    expect(trozo(0, 2, 10)).toBe('M0 0L0.00 -10.00A10 10 0 0 1 0.00 10.00Z')
  })
})
