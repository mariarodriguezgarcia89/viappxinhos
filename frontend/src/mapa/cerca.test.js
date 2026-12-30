import { describe, expect, it } from 'vitest'
import { elMasCercano, porHacer } from './cerca.js'

const HOY = '2027-02-13'
const plan = (id, fecha, hora, lugar = id) => ({ id, fecha, hora, lugar, titulo: id })

describe('avisar al pasar cerca', () => {
  it('cuenta lo de hoy y lo que viene, pero no lo que ya pasó', () => {
    const planes = [
      plan('ayer', '2027-02-12', '20:00'),
      plan('desayuno', HOY, '09:00'),
      plan('museo', HOY, '12:30'),
      plan('sin hora', HOY, null),
      plan('mañana', '2027-02-14', '09:00'),
    ]
    const ids = porHacer(planes, HOY, 14 * 60).map(({ id }) => id)
    expect(ids).toEqual(['museo', 'sin hora', 'mañana'])
  })

  it('elige el más cercano, una sola vez y con buena señal', () => {
    const yo = { lat: 41.1469, lng: -8.6148, precision: 20 }
    const puntos = new Map([
      ['torre', { lat: 41.1458, lng: -8.6139 }], // a unos 140 m
      ['librería', { lat: 41.1468, lng: -8.6149 }], // a unos 15 m
      ['playa', { lat: 41.15, lng: -8.68 }],
      ['perdido', { lat: null, lng: null }],
    ])
    const planes = ['torre', 'librería', 'playa', 'perdido', 'sin buscar'].map((id) => plan(id, HOY, null))
    expect(elMasCercano(planes, puntos, yo, []).actividad.id).toBe('librería')
    expect(elMasCercano(planes, puntos, yo, ['librería']).actividad.id).toBe('torre')
    expect(elMasCercano(planes, puntos, yo, ['librería', 'torre'])).toBeNull()
    expect(elMasCercano(planes, puntos, { ...yo, precision: 1500 }, [])).toBeNull()
    expect(elMasCercano(planes, puntos, null, [])).toBeNull()
  })
})
