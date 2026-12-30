import { describe, expect, it } from 'vitest'
import { extraerBillete } from './extraerBillete.js'
import { agruparEnLineas } from './lineas.js'

const viaje = { fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }

// [x, y, texto] con y hacia abajo, como se ve en la hoja. Datos inventados.
const hoja = (...trozos) => ({
  lineas: agruparEnLineas(
    trozos.map(([x, y, str]) => ({ str, transform: [1, 0, 0, 1, x, 800 - y], width: str.length * 5, height: 10 })),
  ),
})

describe('extraerBillete', () => {
  it('lee un billete de tren en columnas', () => {
    const tren = hoja(
      [40, 20, 'Renfe'],
      [300, 20, 'Localizador: AB12CD'],
      [40, 60, 'Origen'],
      [240, 60, 'Destino'],
      [40, 74, 'Vigo Guixar'],
      [240, 74, 'Oporto Campanha'],
      [40, 100, 'Salida'],
      [240, 100, 'Llegada'],
      [40, 114, '12/02/2027 08:58'],
      [240, 114, '12/02/2027 10:18'],
      [40, 150, 'Tren'],
      [140, 150, 'Coche'],
      [240, 150, 'Asiento'],
      [40, 164, 'CELTA 421'],
      [140, 164, '2'],
      [240, 164, '14A'],
      [40, 200, 'Documento: 00000000T'],
      [40, 230, 'Precio total'],
      [240, 230, '14,95 €'],
    )
    expect(extraerBillete(tren, viaje)).toMatchObject({
      tipo: 'tren',
      compania: 'Renfe',
      origen: 'Vigo Guixar',
      destino: 'Oporto Campanha',
      fecha_salida: '2027-02-12',
      hora_salida: '08:58',
      fecha_llegada: '2027-02-12',
      hora_llegada: '10:18',
      localizador: 'AB12CD',
      precio: '14,95 €',
    })
    expect(JSON.stringify(extraerBillete(tren, viaje))).not.toContain('00000000T')
  })

  it('lee un vuelo con códigos de aeropuerto', () => {
    const vuelo = hoja(
      [40, 20, 'RYANAIR'],
      [40, 34, 'Reserva: K7PQ2M'],
      [40, 60, 'Santiago (SCQ) - Viena (VIE)'],
      [40, 80, 'Vuelo FR 1234'],
      [40, 100, 'vie, 12 feb 2027'],
      [40, 120, 'Salida: 06:25'],
      [240, 120, 'Llegada: 09:40'],
    )
    expect(extraerBillete(vuelo, viaje)).toEqual({
      tipo: 'avion',
      compania: 'Ryanair',
      numero: 'FR 1234',
      origen: 'Santiago (SCQ)',
      destino: 'Viena (VIE)',
      fecha_salida: '2027-02-12',
      hora_salida: '06:25',
      hora_llegada: '09:40',
      localizador: 'K7PQ2M',
    })
  })

  it('lee un autobús con su parada', () => {
    const bus = hoja(
      [40, 20, 'FlixBus'],
      [40, 40, 'Vigo → Oporto'],
      [40, 60, 'Fecha: 12.02.2027'],
      [40, 80, 'Salida 17:15'],
      [240, 80, 'Llegada 18:30'],
      [40, 100, 'Parada de salida: Estación de autobuses, andén 12'],
      [40, 120, 'Total (EUR)'],
      [240, 120, '9,98 €'],
    )
    expect(extraerBillete(bus, viaje)).toMatchObject({
      tipo: 'autobus',
      origen: 'Vigo',
      destino: 'Oporto',
      fecha_salida: '2027-02-12',
      hora_salida: '17:15',
      hora_llegada: '18:30',
      punto_salida: 'Estación de autobuses, andén 12',
      precio: '9,98 €',
    })
  })

  it('no inventa nada con un PDF que no es un billete', () => {
    expect(extraerBillete(hoja([40, 20, 'Lista de la compra'], [40, 40, 'Pan y leche']), viaje)).toEqual({})
  })
})
