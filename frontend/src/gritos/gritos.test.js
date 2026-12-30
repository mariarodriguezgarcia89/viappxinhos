import { describe, expect, it } from 'vitest'
import { FRASES, LARGO_MAXIMO } from './frases.js'
import { elegirVoz, numeroDe, tonoDe } from './robot.js'

const voz = (name, lang, localService = true) => ({ name, lang, localService })

describe('gritos', () => {
  it('las frases caben y no se repiten', () => {
    const todas = FRASES.flatMap(({ frases }) => frases)
    expect(todas.every((frase) => frase.length <= LARGO_MAXIMO)).toBe(true)
    expect(new Set(todas).size).toBe(todas.length)
  })

  it('prefiere las voces del dispositivo y de España, y siempre la misma por persona', () => {
    const voces = [voz('Zira', 'en-US'), voz('Google', 'es-ES', false), voz('Sabina', 'es-MX'), voz('Helena', 'es-ES'), voz('Pablo', 'es_ES')]
    expect([0, 1, 2].map((n) => elegirVoz(voces, n).name)).toEqual(['Helena', 'Pablo', 'Helena'])
    expect(elegirVoz(voces.slice(0, 3), 4).name).toBe('Sabina')
    expect(elegirVoz(voces.slice(0, 2), 4).name).toBe('Google')
    expect(elegirVoz(voces.slice(0, 1), 4)).toBeNull()
    expect(numeroDe('ana')).toBe(numeroDe('ana'))
    expect(numeroDe('ana')).not.toBe(numeroDe('luz'))
    for (let n = 0; n < 20; n++) expect(tonoDe(n)).toBeGreaterThanOrEqual(0.6)
    for (let n = 0; n < 20; n++) expect(tonoDe(n)).toBeLessThanOrEqual(1.41)
  })
})
