import { describe, expect, it } from 'vitest'
import { ciudadDelDia, comoVaElDia, leerPrevision, tipoDeTiempo } from './tiempo.js'

const viaje = { destino: 'Lisboa, Portugal', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-18' }
const va = (origen, destino, fecha_salida, hora_salida = null) => ({ origen, destino, fecha_salida, hora_salida })

describe('previsión', () => {
  it('traduce los códigos', () => {
    const tipos = [0, 1, 2, 3, 45, 51, 65, 73, 80, 86, 95, 99].map(tipoDeTiempo)
    expect(tipos).toEqual(
      ['sol', 'sol', 'claros', 'nube', 'niebla', 'lluvia', 'lluvia', 'nieve', 'lluvia', 'nieve', 'tormenta', 'tormenta'],
    )
  })
  it('redondea y se salta los días a medias', () => {
    const daily = {
      time: ['2027-05-14', '2027-05-15'],
      weather_code: [61, null],
      temperature_2m_max: [16.6, 20],
      temperature_2m_min: [-0.3, 10],
      precipitation_probability_max: [null, 3],
    }
    const dias = { '2027-05-14': { tipo: 'lluvia', max: 17, min: 0, lluvia: null } }
    expect(leerPrevision({ daily })).toEqual({ ahora: null, dias })
    const ahora = (weather_code, is_day) => leerPrevision({ daily, current: { weather_code, is_day, temperature_2m: 17.6 } }).ahora
    expect([ahora(0, 1), ahora(0, 0), ahora(61, 0)]).toEqual([
      { tipo: 'sol', grados: 18 },
      { tipo: 'noche', grados: 18 },
      { tipo: 'lluvia', grados: 18 },
    ])
  })
})

describe('ciudad de cada día', () => {
  const dia = (transportes, fecha) => ciudadDelDia(viaje, transportes, fecha)
  it('sin transportes, el destino', () => expect(dia([], '2027-05-15')).toBe(viaje.destino))
  it('cambia al día siguiente de ir a otra ciudad, y vuelve', () => {
    const lista = [
      va('Oporto', 'Lisboa', '2027-05-17'),
      va('Vigo', 'Lisboa', '2027-05-14'),
      va('Lisboa', 'Oporto', '2027-05-15'),
      va('Lisboa', 'Vigo', '2027-05-18'),
    ]
    const dias = ['14', '15', '16', '17', '18'].map((n) => dia(lista, `2027-05-${n}`))
    expect(dias).toEqual([viaje.destino, viaje.destino, 'Oporto', 'Oporto', viaje.destino])
  })
  it('una excursión de ida y vuelta en el día no cuenta', () => {
    const lista = [va('Sintra', 'Lisboa', '2027-05-15', '19:00'), va('Lisboa', 'Sintra', '2027-05-15', '09:00')]
    expect(dia(lista, '2027-05-16')).toBe(viaje.destino)
  })
  it('si alguien se vuelve antes a casa, el resto sigue allí', () => {
    const lista = [va('Vigo', 'Lisboa', '2027-05-14'), va('Lisboa', 'Vigo', '2027-05-15')]
    expect(dia(lista, '2027-05-16')).toBe(viaje.destino)
  })
})

describe('cómo va el día', () => {
  const cambios = (datos, hoy = '2027-05-15') => comoVaElDia(viaje, datos, hoy).map(({ cambio }) => cambio)
  const tiempo = (tipo, max, lluvia = 0) => ({ tipo, max, min: 0, lluvia })
  it('según el tiempo', () => {
    expect(cambios({ tiempo: tiempo('sol', 24) })).toEqual([])
    expect(cambios({ tiempo: tiempo('sol', 30) })).toEqual(['calor'])
    expect(cambios({ tiempo: tiempo('lluvia', 15, 80) })).toEqual(['chubasquero'])
    expect(cambios({ tiempo: tiempo('lluvia', 15, 20) })).toEqual([])
    expect(cambios({ tiempo: tiempo('lluvia', 5, 90) })).toEqual(['abrigo'])
  })
  it('según lo que se durmió', () => {
    expect(cambios({ actividades: [{ fecha: '2027-05-14', hora: '23:30' }] })).toEqual(['ojeras'])
    expect(cambios({ actividades: [{ fecha: '2027-05-15', hora: '02:00' }] })).toEqual(['ojeras'])
    expect(cambios({ transportes: [va('Lisboa', 'Oporto', '2027-05-15', '06:40')] })).toEqual(['ojeras'])
    expect(cambios({ actividades: [{ fecha: '2027-05-15', hora: null }, { fecha: '2027-05-15', hora: '10:00' }] })).toEqual([])
  })
  it('solo mientras dura el viaje', () => {
    expect(cambios({ tiempo: tiempo('sol', 40) }, '2027-05-13')).toEqual([])
    expect(cambios({ tiempo: tiempo('sol', 40) }, '2027-05-19')).toEqual([])
  })
})
