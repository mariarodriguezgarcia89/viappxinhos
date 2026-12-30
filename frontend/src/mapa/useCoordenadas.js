import { useCallback, useMemo } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { useDatos } from '../viajes/useDatos.js'

// Los puntos del mapa de un viaje, por el texto con el que se buscaron
export function useCoordenadas(viajeId) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viajeId}/coordenadas`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const puntos = useMemo(() => new Map(datos?.coordenadas.map((punto) => [punto.texto, punto])), [datos])
  const guardar = useCallback(
    async (texto, punto, aMano) => {
      const { sitio } = await pedir(ruta, { method: 'PUT', body: { texto, ...punto, a_mano: aMano } })
      cambiar(({ coordenadas }) => ({ coordenadas: [...coordenadas.filter((otro) => otro.texto !== texto), sitio] }))
    },
    [pedir, ruta, cambiar],
  )
  return { hay: Boolean(datos), puntos, guardar, error, recargar }
}
