import { describe, expect, it } from 'vitest'
import { esLaCalle, limpiar } from './buscar.js'

describe('limpiar', () => {
  it.each([
    ['Ribeira, Oporto', 'Ribeira'],
    ['Oporto', ''],
    ['Catedral de Oporto', 'Catedral'],
    ['Sé do Porto', 'Sé'],
    ['Rua Inventada 12, 4000-000 Oporto, Portugal', 'Rua Inventada 12, 4000-000'],
    ['Torre dos Clérigos', 'Torre dos Clérigos'],
    ['Museo del Prado', 'Museo del Prado'],
  ])('%s', (texto, limpio) => expect(limpiar(texto, 'Oporto, Portugal', 'Porto')).toBe(limpio))

  it('quita «estación de tren de»', () => {
    expect(limpiar('Estación de tren de Vigo Guixar', 'Vigo', 'Vigo')).toBe('Guixar')
    expect(limpiar('Estación de autobuses de Vigo', 'Vigo', 'Vigo')).toBe('')
    expect(limpiar('Estación Campanhã', 'Oporto')).toBe('Campanhã')
    expect(limpiar('Terminal Intermodal de Campanhã, Oporto', 'Oporto')).toBe('Terminal Intermodal de Campanhã')
  })
})

it('con número de calle, solo vale si es esa calle', () => {
  expect(esLaCalle('Rua das Flores 12', { street: 'Rua das Flores' })).toBe(true)
  expect(esLaCalle('Rua Inventada 12, 4000-000', { street: 'Rua do Campo' })).toBe(false)
  expect(esLaCalle('Catedral', { name: 'Sé do Porto' })).toBe(true)
})
