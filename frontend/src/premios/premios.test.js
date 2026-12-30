import { describe, expect, it } from 'vitest'
import { enLineas } from '../dibujo/papel.js'
import { TRAZOS } from '../dibujo/trazos.js'
import { PREMIOS } from './premios.js'

describe('premios', () => {
  it('todos tienen su icono y ninguno se repite', () => {
    expect(new Set(PREMIOS.map(({ id }) => id)).size).toBe(8)
    for (const { icono } of PREMIOS) expect(TRAZOS[icono], icono).toBeTruthy()
  })
  it('parte los textos largos sin perder nada', () => {
    const mide = (texto) => texto.length
    expect(enLineas('Por no querer irse nunca a dormir', 14, mide)).toEqual(['Por no querer', 'irse nunca a', 'dormir'])
    expect(enLineas('Larguísimaaaaaaaa', 5, mide)).toEqual(['Larguísimaaaaaaaa'])
  })
})
