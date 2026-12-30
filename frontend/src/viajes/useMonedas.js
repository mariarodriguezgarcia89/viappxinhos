import { useEffect, useState } from 'react'
import { buscarCiudad } from '../mapa/buscar.js'
import { monedaDelPais } from './cambio.js'

// La moneda del destino, o null si es el euro o no se sabe.
function useMonedaDelViaje({ destino }) {
  const [moneda, setMoneda] = useState(null)
  useEffect(() => {
    let cancelado = false
    buscarCiudad(destino)
      .then((ciudad) => !cancelado && setMoneda(monedaDelPais(ciudad?.pais)))
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [destino])
  return moneda
}

const SIN_GASTOS = []

// Las que se usan en el viaje, con la del destino la primera.
export function useMonedas(viaje, gastos = SIN_GASTOS) {
  const delViaje = useMonedaDelViaje(viaje)
  return [...new Set([delViaje, ...gastos.map(({ moneda }) => moneda)])].filter(Boolean)
}
