import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { calcularDeudas, calcularSaldos, repartir } from '../src/viajes/cuentas.js'

const gasto = (pagado_por, centimos, entre) => ({ id: randomUUID(), pagado_por, centimos, entre })

describe('cuentas', () => {
  it('reparte sin perder céntimos', () => {
    const partes = [...repartir(gasto('a', 1000, ['a', 'b', 'c'])).values()]
    expect(partes.sort()).toEqual([333, 333, 334])
    expect([...repartir(gasto('a', 1, ['a', 'b', 'c'])).values()].sort()).toEqual([0, 0, 1])
  })

  it('un pago deja la deuda a cero', () => {
    const cena = gasto('a', 6000, ['a', 'b', 'c'])
    expect(calcularDeudas(calcularSaldos([cena]))).toEqual([
      { de: 'b', a: 'a', centimos: 2000 },
      { de: 'c', a: 'a', centimos: 2000 },
    ])
    expect(calcularDeudas(calcularSaldos([cena, gasto('b', 2000, ['a'])]))).toEqual([
      { de: 'c', a: 'a', centimos: 2000 },
    ])
  })

  it('con gastos al azar, los saldos suman cero y las deudas los cuadran en pocos pagos', () => {
    const gente = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    const azar = (n) => Math.floor(Math.random() * n)
    for (let vez = 0; vez < 300; vez++) {
      const gastos = Array.from({ length: 1 + azar(20) }, () => {
        const entre = gente.filter(() => Math.random() < 0.7)
        return gasto(gente[azar(7)], 1 + azar(50000), entre.length > 0 ? entre : ['a'])
      })
      const saldos = calcularSaldos(gastos)
      expect([...saldos.values()].reduce((x, y) => x + y, 0)).toBe(0)
      const deudas = calcularDeudas(new Map(saldos))
      expect(deudas.length).toBeLessThan(gente.length)
      for (const { de, a, centimos } of deudas) {
        expect(centimos).toBeGreaterThan(0)
        saldos.set(de, saldos.get(de) + centimos)
        saldos.set(a, saldos.get(a) - centimos)
      }
      expect([...saldos.values()].every((centimos) => centimos === 0)).toBe(true)
    }
  })
})
