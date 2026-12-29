import { describe, expect, it } from 'vitest'
import { leerPlazo, extraerReserva, leerFecha } from './extraer.js'
import { agruparEnLineas } from './lineas.js'

const viaje = { fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }

// [x, y, texto] con y hacia abajo, como se ve en la hoja. Datos inventados.
const hoja = (...trozos) =>
  agruparEnLineas(
    trozos.map(([x, y, str]) => ({ str, transform: [1, 0, 0, 1, x, 800 - y], width: str.length * 5, height: 10 })),
  )

const booking = hoja(
  [40, 20, 'Booking.com'],
  [300, 20, 'Confirmación de la reserva'],
  [300, 34, 'NÚMERO DE CONFIRMACIÓN: 1234.567.890'],
  [300, 48, 'CÓDIGO PIN: 0042'],
  [40, 80, 'Hotel Ribeira Inventado'],
  [40, 94, 'Dirección: Rua Inventada 12, 4000-000'],
  [40, 106, 'Oporto, Portugal'],
  [40, 120, 'Teléfono: +351 220 000 000'],
  [40, 134, 'Coordenadas GPS: N 041° 8.4, W 8° 36.6'],
  [40, 170, 'ENTRADA'],
  [160, 170, 'SALIDA'],
  [280, 170, 'UNIDADES'],
  [360, 170, 'NOCHES'],
  [50, 186, '12'],
  [170, 186, '14'],
  [290, 186, '1'],
  [370, 186, '2'],
  [40, 200, 'FEBRERO'],
  [160, 200, 'FEBRERO'],
  [40, 214, 'viernes'],
  [160, 214, 'domingo'],
  [40, 228, '15:00 - 00:00'],
  [160, 228, '08:00 - 11:00'],
  [40, 270, 'PRECIO'],
  [40, 284, '1 habitación'],
  [300, 284, '€ 200'],
  [40, 298, 'Precio'],
  [300, 298, '€ 240,50'],
  [40, 340, 'Habitación Doble con vistas al río'],
  [40, 354, 'Nombre del cliente: Persona Inventada / para 2 adultos, 1 niño'],
  [40, 368, 'Régimen de comidas: El desayuno está incluido en el precio.'],
  [40, 400, 'Condiciones de cancelación: Cancelación gratuita hasta el 10 de febrero de'],
  [40, 412, '2027 a las 23:59. Después se cobra la primera noche.'],
  [40, 440, 'Pago: tarjeta terminada en 1111'],
)

const airbnb = hoja(
  [40, 20, 'Airbnb'],
  [40, 50, 'Tu reserva en Ático inventado con terraza está confirmada'],
  [40, 80, 'Llegada'],
  [300, 80, 'Salida'],
  [40, 94, 'vie, 12 feb 2027'],
  [300, 94, 'dom, 14 feb 2027'],
  [40, 108, '16:00'],
  [300, 108, '10:00'],
  [40, 140, 'Alojamiento entero en Oporto'],
  [40, 170, 'Viajeros'],
  [40, 184, '4 viajeros'],
  [40, 210, 'Código de confirmación'],
  [40, 224, 'HMABC12345'],
  [40, 250, 'Dirección'],
  [40, 264, 'Rua Inventada 34, 2.º, Oporto, Portugal'],
  [40, 290, 'Total (EUR)'],
  [300, 290, '310,00 €'],
)

describe('leerPlazo', () => {
  it.each([
    ['Cancelación gratuita hasta el 10 de febrero de 2027 a las 23:59.', '2027-02-10'],
    ['Cancelación gratuita hasta las 23:59 del 10 feb', '2027-02-10'],
    ['Cancelación gratuita hasta el 10 feb 2027 a las 00:00', '2027-02-09'],
    ['Cancela gratis antes del 1 feb', '2027-01-31'],
    ['Free cancellation until February 10, 2027 11:59 PM', '2027-02-10'],
    ['Free cancellation before 10 Feb', '2027-02-09'],
    ['Cancelación gratuita hasta el 28 de diciembre', '2026-12-28'],
    ['Cancelación gratuita durante 48 horas', null],
    ['No reembolsable', null],
    [undefined, null],
  ])('%s', (texto, dia) => expect(leerPlazo(texto, viaje)).toBe(dia))
})

describe('extraerReserva', () => {
  it('lee una confirmación de Booking, con las fechas en columnas y sin año', () => {
    const datos = extraerReserva(
      {
        lineas: booking,
        enlaces: [
          'https://secure.booking.com/myreservations.html?auth_key=secreto',
          'https://www.booking.com/hotel/pt/inventado.es.html?aid=1&label=x',
        ],
      },
      viaje,
    )
    expect(datos).toEqual({
      sitio: 'booking',
      nombre: 'Hotel Ribeira Inventado',
      direccion: 'Rua Inventada 12, 4000-000 Oporto, Portugal',
      enlace_reserva: 'https://www.booking.com/hotel/pt/inventado.es.html',
      fecha_entrada: '2027-02-12',
      fecha_salida: '2027-02-14',
      hora_entrada: '15:00',
      hora_salida: '11:00',
      numero_reserva: '1234.567.890',
      pin: '0042',
      habitacion: 'Habitación Doble con vistas al río',
      huespedes: '2 adultos, 1 niño',
      desayuno: true,
      cancelar_hasta: '2027-02-10',
      cancelacion: 'Cancelación gratuita hasta el 10 de febrero de 2027 a las 23:59.',
      precio: '€ 240,50',
      telefono: '+351 220 000 000',
    })
  })

  it('lee una de Airbnb, que no tiene PIN', () => {
    expect(extraerReserva({ lineas: airbnb }, viaje)).toEqual({
      sitio: 'airbnb',
      nombre: 'Ático inventado con terraza',
      direccion: 'Rua Inventada 34, 2.º, Oporto, Portugal',
      fecha_entrada: '2027-02-12',
      fecha_salida: '2027-02-14',
      hora_entrada: '16:00',
      hora_salida: '10:00',
      numero_reserva: 'HMABC12345',
      habitacion: 'Alojamiento entero en Oporto',
      huespedes: '4 viajeros',
      precio: '310,00 €',
    })
  })

  it('en inglés', () => {
    const lineas = hoja(
      [40, 20, 'Booking.com'],
      [40, 40, 'Confirmation number: 9876.543.210'],
      [40, 54, 'PIN code: 1357'],
      [40, 80, 'Check-in'],
      [200, 80, 'Friday, February 12, 2027 (3:00 PM - 11:00 PM)'],
      [40, 94, 'Check-out'],
      [200, 94, 'Sunday, February 14, 2027 (until 11:00 AM)'],
      [40, 120, 'Breakfast is not included.'],
      [40, 140, 'Total price'],
      [200, 140, 'EUR 180'],
    )
    expect(extraerReserva({ lineas }, viaje)).toEqual({
      sitio: 'booking',
      fecha_entrada: '2027-02-12',
      fecha_salida: '2027-02-14',
      hora_entrada: '15:00',
      hora_salida: '11:00',
      numero_reserva: '9876.543.210',
      pin: '1357',
      desayuno: false,
      precio: 'EUR 180',
    })
  })

  it('no se inventa nada si el documento es otra cosa', () => {
    const lineas = hoja([40, 20, 'Lista de la compra'], [40, 40, 'Pan, leche y 6 huevos'])
    expect(extraerReserva({ lineas }, viaje)).toEqual({})
  })
})

describe('leerFecha', () => {
  it.each([
    ['viernes, 12 de febrero de 2027', '2027-02-12'],
    ['12/02/2027', '2027-02-12'],
    ['12 FEB. 15:00', '2027-02-12'],
    ['Feb 12 15:00', '2027-02-12'],
    ['31 de febrero de 2027', null],
    ['de 15:00 a 18:00', null],
  ])('%s', (texto, fecha) => expect(leerFecha(texto, viaje) ?? null).toBe(fecha))

  it('sin año, elige el que cae más cerca del viaje', () => {
    const finDeAno = { fecha_inicio: '2026-12-30', fecha_fin: '2027-01-02' }
    expect(leerFecha('30 diciembre', finDeAno)).toBe('2026-12-30')
    expect(leerFecha('2 enero', finDeAno)).toBe('2027-01-02')
  })
})
