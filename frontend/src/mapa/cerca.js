import { useSyncExternalStore } from 'react'
import { diaCorto, diasHasta } from '../viajes/fechas.js'
import { metrosEntre } from './ubicacion.js'

export const RADIO = 300 // metros
const PASADO = 2 * 60 // minutos: un plan de hace más de dos horas ya no interesa

/* ---------- Lo que se recuerda en este dispositivo ---------- */

const CLAVE = 'viappxinhos.cerca'
const CLAVE_AVISADOS = 'viappxinhos.cerca-avisados'
const oyentes = new Set()

export function ponerCerca(si) {
  if (si) localStorage.setItem(CLAVE, 'si')
  else localStorage.removeItem(CLAVE)
  oyentes.forEach((avisar) => avisar())
}
const escuchar = (avisar) => {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}
export const useCerca = () => useSyncExternalStore(escuchar, () => localStorage.getItem(CLAVE) === 'si')

export function leerAvisados() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_AVISADOS)) ?? []
  } catch {
    return []
  }
}
export const guardarAvisados = (ids) => localStorage.setItem(CLAVE_AVISADOS, JSON.stringify(ids.slice(-200)))

/* ---------- Qué hay cerca ---------- */

// Lo de hoy (si no hace ya rato que pasó) y lo de los próximos días. 'minutos', los que van de día.
export const porHacer = (actividades, hoy, minutos) =>
  actividades.filter(({ fecha, hora }) => {
    if (fecha !== hoy || !hora) return fecha >= hoy
    const [h, m] = hora.split(':').map(Number)
    return h * 60 + m > minutos - PASADO
  })

// El plan más cercano de los que están a un paso, o null. Con mala señal no se dice nada.
export function elMasCercano(actividades, puntos, yo, avisados) {
  if (!yo || yo.precision > RADIO) return null
  let mejor = null
  for (const actividad of actividades) {
    const punto = puntos.get(actividad.lugar ?? actividad.titulo)
    if (punto?.lat == null || avisados.includes(actividad.id)) continue
    const metros = metrosEntre(yo, punto)
    if (metros <= RADIO && !(mejor?.metros <= metros)) mejor = { actividad, punto, metros }
  }
  return mejor
}

// «hoy a las 11:00», «mañana», «el jue, 31 dic»
export function cuandoToca({ fecha, hora }) {
  const dias = diasHasta(fecha)
  const dia = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `el ${diaCorto(fecha)}`
  return hora ? `${dia} a las ${hora}` : dia
}
