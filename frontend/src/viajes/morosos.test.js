import { describe, expect, it } from 'vitest'
import { loQueDice, rinconDeMorosos } from './morosos.js'

const gente = ['ana', 'luz', 'eva', 'sol', 'mar'].map((id) => ({ id }))
const quienes = ({ morosos }) => morosos.map(({ persona }) => persona.id)

describe('rinconDeMorosos', () => {
  it('ordena por deuda, encoge según lo que se deba y dice a quién', () => {
    const rincon = rinconDeMorosos(gente, { ana: 11000, luz: -1000, eva: -9000, sol: -1000 })
    expect(quienes(rincon)).toEqual(['eva', 'luz'])
    expect(rincon.morosos.map(({ nivel, alto, debe }) => [nivel, alto, debe])).toEqual([[3, 61, 9000], [1, 183, 1000]])
    expect(rincon).toMatchObject({ resto: 1, cobra: { id: 'ana' } })
    expect(loQueDice(rincon.morosos)).toBe('Casi ni os veo.')
  })

  it('cambia de tamaño justo en 20 y en 75 euros', () => {
    const alto = (centimos) => rinconDeMorosos(gente, { ana: -centimos }).morosos[0].alto
    expect([1, 1999, 2000, 7499, 7500].map(alto)).toEqual([183, 183, 122, 122, 61])
  })

  it('con importes de miles caben menos', () => {
    const deben = (centimos) => ({ ana: 1, luz: -centimos, eva: -centimos, sol: -centimos })
    expect(quienes(rinconDeMorosos(gente, deben(99999)))).toHaveLength(3)
    expect(quienes(rinconDeMorosos(gente, deben(100000)))).toHaveLength(2)
  })

  it('en paz no hay nadie, y puede cobrar alguien que ya no está', () => {
    expect(rinconDeMorosos(gente, {})).toEqual({ morosos: [], resto: 0, cobra: null })
    expect(rinconDeMorosos(gente, { otra: 500, luz: -500 }).cobra).toBeNull()
  })
})
