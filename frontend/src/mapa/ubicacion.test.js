import { describe, expect, it } from 'vitest'
import { distancia, metrosEntre } from './ubicacion.js'

describe('ubicación', () => {
  it('mide en línea recta', () => {
    const [vigo, oporto] = [{ lat: 42.2406, lng: -8.7207 }, { lat: 41.1579, lng: -8.6291 }]
    expect(metrosEntre(vigo, oporto) / 1000).toBeCloseTo(120.6, 0)
    expect(metrosEntre(vigo, vigo)).toBe(0)
  })
  it('dice la distancia sin más detalle del que hace falta', () => {
    expect([0, 347, 996, 1420, 9960, 12600, 1230400].map(distancia)).toEqual([
      '10 m', '350 m', '1 km', '1,4 km', '10 km', '13 km', '1230 km',
    ])
  })
})
