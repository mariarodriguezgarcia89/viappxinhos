import { describe, expect, it } from 'vitest'
import { elegirCiudad, esLaCalle, limpiar } from './buscar.js'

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

describe('elegirCiudad', () => {
  const sitio = (name, country, country_code, population, resto) => ({ name, country, country_code, population, feature_code: 'PPL', ...resto })
  const cordobas = [sitio('Córdoba', 'Argentina', 'AR', 2106734), sitio('Córdoba', 'España', 'ES', 325708)]
  const napoles = [sitio('Napoles', 'Filipinas', 'PH', 5440), sitio('Nápoles', 'Italia', 'IT', 909048), sitio('Nápoles', 'México', 'MX', 13)]

  it.each([
    ['Nápoles, Italia', napoles, 'IT'],
    ['napoles', napoles, 'IT'],
    ['Nápoles, México', napoles, 'MX'],
    ['Córdoba', cordobas, 'ES'],
    ['Córdoba, Argentina', cordobas, 'AR'],
  ])('%s', (texto, resultados, pais) => expect(elegirCiudad(resultados, texto).country_code).toBe(pais))

  it('entiende la provincia, y no coge países ni sitios de otro lado', () => {
    expect(elegirCiudad([sitio('Vigo', 'España', 'ES', 293642, { admin2: 'Provincia de Pontevedra' })], 'Vigo, Pontevedra')).toBeTruthy()
    expect(elegirCiudad(cordobas, 'Córdoba, Francia')).toBe(null)
    expect(elegirCiudad([sitio('Rumanía', 'Rumanía', 'RO', 19020271, { feature_code: 'PCLI' })], 'Rumanía')).toBe(null)
  })
})
