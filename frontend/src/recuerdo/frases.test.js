import { describe, expect, it } from 'vitest'
import { azar, carta, dinero, horoscopo, portada, quienMasDebe, reportaje } from './frases.js'

const gente = ['Ana', 'Bea', 'Leo'].map((nombre, i) => ({ id: `p${i}`, nombre }))
const viaje = { id: 'v1', destino: 'Oporto, Portugal', fecha_inicio: '2027-01-02', fecha_fin: '2027-01-05', participantes: gente }
const actividades = ['tour', 'restaurante', 'monumento', 'museo', 'sitio_interes', 'otro'].map((tipo, i) => ({
  tipo,
  titulo: `Plan ${i}`,
  lugar: i % 2 ? 'Ribeira' : null,
  hora: i % 3 ? '10:00' : null,
}))
const fotos = [{ id: 'f', dia: '2027-01-03', pie: 'Qué viento', autora_id: 'p1' }]
const premios = { abiertos: true, resultados: { tarde: { ganan: ['p2'] }, queja: { ganan: ['p0', 'p1'] }, siesta: { ganan: ['p0'] }, alma: { ganan: ['p1'] } } }
const lleno = { viaje, actividades, fotos, total: 75000, saldos: { p0: 4400, p1: -1000, p2: -3400 }, premios, gastos: [] }
const vacio = { viaje }
const versiones = Array.from({ length: 40 }, (_, version) => version)
const sinHuecos = (algo) => expect(JSON.stringify(algo)).not.toMatch(/undefined|null|NaN|\[object|\$\{/)

describe('frases del recuerdo', () => {
  it('la carta cuenta lo que pasó, sin huecos, con datos o sin ellos', () => {
    for (const version of versiones) {
      sinHuecos(carta(lleno, { version }))
      sinHuecos(carta(vacio, { version }))
    }
    const texto = carta(lleno).texto.replace(/\u00a0/g, ' ')
    expect(texto).toContain('En cuatro días cayeron seis planes, una foto y 750 € entre todo el grupo.')
    expect(texto).toContain('Ana durmió en cualquier sitio y postura y Leo todavía debe 34 €.')
    expect(texto).toContain('Sin Bea no habría sido igual.')
  })
  it('sin deudas no se cuenta quién debe, en ningún sitio', () => {
    for (const version of versiones) {
      expect(carta(lleno, { version, deudas: false }).texto).not.toMatch(/debe|34/)
      expect(JSON.stringify(portada(lleno, { version, deudas: false }))).not.toMatch(/34|cartera/)
    }
  })
  it('la portada y los reportajes salen enteros, con datos o sin ellos', () => {
    for (const version of versiones) {
      for (const datos of [lleno, vacio]) sinHuecos(portada(datos, { version }))
      const transporte = { tipo: 'tren', origen: 'Vigo', destino: 'Oporto' }
      const planes = [{ hora: '08:00', transporte }, ...actividades.map((actividad) => ({ hora: actividad.hora, actividad }))]
      for (const hay of [planes, planes.slice(1), planes.slice(0, 1), []]) {
        sinHuecos(reportaje(lleno, { dia: '2027-01-03', planes: hay, fotos: version % 2 ? fotos : [] }, { version }))
      }
    }
    const { cita } = reportaje(lleno, { dia: '2027-01-03', planes: [], fotos })
    expect(cita).toEqual(['Qué viento', 'Bea, al pie de una foto'])
  })
  it('la misma versión sale siempre igual', () => {
    expect(carta(lleno, { version: 3 })).toEqual(carta(lleno, { version: 3 }))
    expect(new Set(versiones.map((version) => carta(lleno, { version }).texto)).size).toBeGreaterThan(5)
    expect(azar('a').baraja([1, 2, 3, 4]).toSorted()).toEqual([1, 2, 3, 4])
    expect(new Set(horoscopo(viaje).map(({ texto }) => texto)).size).toBe(3)
  })
  it('las deudas de céntimos no cuentan', () => {
    expect(quienMasDebe(viaje, { p0: 50, p1: -50 })).toBeNull()
    expect(quienMasDebe(viaje, { p2: -3400 })).toEqual({ quien: gente[2], centimos: 3400 })
    expect(dinero(3400).replace(/\s/, ' ')).toBe('34 €')
    expect(dinero(1250).replace(/\s/, ' ')).toBe('12,50 €')
  })
})
