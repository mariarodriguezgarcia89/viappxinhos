import { useCallback, useEffect, useState } from 'react'

// Metros entre dos puntos { lat, lng }, en línea recta
export function metrosEntre(a, b) {
  const rad = (grados) => (grados * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

// «350 m», «1,4 km», «1230 km»
export function distancia(metros) {
  if (metros < 995) return `${Math.max(10, Math.round(metros / 10) * 10)} m`
  const km = metros / 1000
  return `${km.toLocaleString('es', { maximumFractionDigits: km < 9.95 ? 1 : 0, useGrouping: false })} km`
}

const SIN_PERMISO = 'No hay permiso para saber dónde estás. Actívalo en los ajustes de ubicación del móvil o del navegador.'
const SIN_SENAL = 'No se ha podido saber dónde estás. Mira si tienes la ubicación encendida y vuelve a probar.'

// Dónde está quien mira el mapa, solo desde que lo pide y mientras lo tiene abierto. No sale del dispositivo.
export function useUbicacion() {
  const [estado, setEstado] = useState({ pidiendo: false, punto: null, fallo: '' })
  const { pidiendo } = estado

  useEffect(() => {
    if (!pidiendo) return
    const vigia = navigator.geolocation.watchPosition(
      ({ coords }) =>
        setEstado({
          pidiendo: true,
          punto: { lat: coords.latitude, lng: coords.longitude, precision: coords.accuracy },
          fallo: '',
        }),
      ({ code, PERMISSION_DENIED }) =>
        setEstado(({ punto }) =>
          code === PERMISSION_DENIED
            ? { pidiendo: false, punto: null, fallo: SIN_PERMISO }
            : punto // perder la señal un momento, en un túnel, no es para avisar
              ? { pidiendo: true, punto, fallo: '' }
              : { pidiendo: false, punto: null, fallo: SIN_SENAL },
        ),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
    )
    return () => navigator.geolocation.clearWatch(vigia)
  }, [pidiendo])

  const pedir = useCallback(() => {
    if (navigator.geolocation) setEstado((antes) => ({ ...antes, pidiendo: true, fallo: '' }))
    else setEstado({ pidiendo: false, punto: null, fallo: SIN_SENAL })
  }, [])

  return { ...estado, sinPermiso: estado.fallo === SIN_PERMISO, pedir }
}
