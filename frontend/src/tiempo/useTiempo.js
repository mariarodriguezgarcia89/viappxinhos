import { useEffect, useState } from 'react'
import { buscarCiudad } from '../mapa/buscar.js'
import { diasDelViaje, diasHasta, fechaDeHoy, haTerminado } from '../viajes/fechas.js'
import { DIAS_DE_PREVISION, ciudadDelDia, pedirPrevision } from './tiempo.js'

// 'ahora' es el tiempo de este momento donde se está o, si aún no ha empezado el viaje, en el destino:
// { ciudad, tipo, grados } o null. Y el de un día del viaje: tiempoDe('AAAA-MM-DD') da { ciudad, tipo, max, min, lluvia } o null.
// Si el servicio falla o no conoce la ciudad, no hay tiempo y todo lo demás sigue igual.
export function useTiempo(viaje, transportes) {
  const [previsiones, setPrevisiones] = useState({})
  const seSabe = (dia) => diasHasta(dia) >= 0 && diasHasta(dia) <= DIAS_DE_PREVISION
  const ciudadDeHoy = haTerminado(viaje) ? '' : ciudadDelDia(viaje, transportes, fechaDeHoy())
  const ciudades = [
    ...new Set([
      ciudadDeHoy,
      ...diasDelViaje(viaje, [])
        .filter(seSabe)
        .map((dia) => ciudadDelDia(viaje, transportes, dia)),
    ]),
  ].join('\n')

  useEffect(() => {
    let cancelado = false
    for (const ciudad of ciudades.split('\n').filter(Boolean)) {
      buscarCiudad(ciudad)
        .then((lugar) => lugar && pedirPrevision(lugar))
        .then((prevision) => {
          if (prevision && !cancelado) setPrevisiones((anteriores) => ({ ...anteriores, [ciudad]: prevision }))
        })
        .catch(() => {})
    }
    return () => {
      cancelado = true
    }
  }, [ciudades])

  const tiempoDe = (dia) => {
    if (dia < viaje.fecha_inicio || dia > viaje.fecha_fin) return null
    const ciudad = ciudadDelDia(viaje, transportes, dia)
    const tiempo = previsiones[ciudad]?.dias[dia]
    return tiempo ? { ciudad, ...tiempo } : null
  }
  const actual = previsiones[ciudadDeHoy]?.ahora
  return { tiempoDe, ahora: actual ? { ciudad: ciudadDeHoy, ...actual } : null }
}
