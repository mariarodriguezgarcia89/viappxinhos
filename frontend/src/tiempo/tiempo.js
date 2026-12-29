// Qué tiempo va a hacer en cada día del viaje, con Open-Meteo. Es gratuito, sin clave y para usos no
// comerciales, y pide que se le cite. Solo sabe lo que pasará en los próximos días.
import { fechaDeHoy } from '../viajes/fechas.js'

const OPEN_METEO = import.meta.env?.VITE_TIEMPO_URL || 'https://api.open-meteo.com/v1/forecast'
export const DIAS_DE_PREVISION = 15 // de hoy en adelante
const CADUCA = 15 * 60 * 1000

export const TIEMPOS = {
  sol: 'Sol',
  noche: 'Despejado',
  claros: 'Nubes y claros',
  nube: 'Nublado',
  niebla: 'Niebla',
  lluvia: 'Lluvia',
  nieve: 'Nieve',
  tormenta: 'Tormenta',
}

// Los códigos son los de la Organización Meteorológica Mundial
export function tipoDeTiempo(codigo) {
  if (codigo <= 1) return 'sol'
  if (codigo === 2) return 'claros'
  if (codigo === 3) return 'nube'
  if (codigo <= 48) return 'niebla'
  if (codigo >= 95) return 'tormenta'
  return (codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86 ? 'nieve' : 'lluvia'
}

// El de ahora mismo: { tipo, grados } o null
function leerAhora({ weather_code: codigo, temperature_2m: grados, is_day: deDia } = {}) {
  if (codigo == null || grados == null) return null
  const tipo = tipoDeTiempo(codigo)
  return { tipo: tipo === 'sol' && deDia === 0 ? 'noche' : tipo, grados: Math.round(grados) || 0 }
}

// { ahora, dias: { 'AAAA-MM-DD': { tipo, max, min, lluvia } } }, sin los días que vengan a medias
export function leerPrevision({ current, daily }) {
  const dias = Object.fromEntries(
    daily.time
      .map((dia, i) => [
        dia,
        {
          codigo: daily.weather_code[i],
          max: daily.temperature_2m_max[i],
          min: daily.temperature_2m_min[i],
          lluvia: daily.precipitation_probability_max[i] ?? null,
        },
      ])
      .filter(([, { codigo, max, min }]) => codigo != null && max != null && min != null)
      .map(([dia, { codigo, max, min, lluvia }]) => [
        dia,
        // El || 0 quita el «-0°»
        { tipo: tipoDeTiempo(codigo), max: Math.round(max) || 0, min: Math.round(min) || 0, lluvia },
      ]),
  )
  return { ahora: leerAhora(current), dias }
}

const guardadas = new Map()
export function pedirPrevision({ lat, lng }) {
  // Con dos decimales (un kilómetro) sobra
  const punto = { latitude: lat.toFixed(2), longitude: lng.toFixed(2) }
  const clave = `${punto.latitude},${punto.longitude}`
  const guardada = guardadas.get(clave)
  if (guardada && Date.now() - guardada.momento < CADUCA) return guardada.prevision
  const parametros = new URLSearchParams({
    ...punto,
    current: 'weather_code,temperature_2m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: 16,
  })
  const prevision = fetch(`${OPEN_METEO}?${parametros}`, { signal: AbortSignal.timeout(8000) }).then(async (res) => {
    if (!res.ok) throw new Error('El servicio del tiempo no responde')
    return leerPrevision(await res.json())
  })
  guardadas.set(clave, { momento: Date.now(), prevision })
  prevision.catch(() => guardadas.delete(clave))
  return prevision
}

const igual = (ciudad) => ciudad.trim().toLowerCase()

// En qué ciudad se está cada día: el destino del viaje o, si ya se ha viajado a otra, esa. Las ciudades
// de donde sale la gente no cuentan: si alguien se vuelve antes a casa, el resto sigue en su sitio.
export function ciudadDelDia(viaje, transportes, dia) {
  const esElDestino = (ciudad) => igual(viaje.destino).includes(igual(ciudad))
  const enOrden = transportes.toSorted((a, b) =>
    `${a.fecha_salida} ${a.hora_salida ?? ''}`.localeCompare(`${b.fecha_salida} ${b.hora_salida ?? ''}`),
  )
  const casas = new Set()
  const visitadas = new Set()
  let ciudad = viaje.destino
  for (const { origen, destino, fecha_salida } of enOrden) {
    if (!esElDestino(origen) && !visitadas.has(igual(origen))) casas.add(igual(origen))
    visitadas.add(igual(destino))
    if (fecha_salida >= dia || casas.has(igual(destino))) continue
    // Con su país, que «Oporto» a secas puede ser otro
    ciudad = esElDestino(destino) ? viaje.destino : destino
  }
  return ciudad
}

const DE_NOCHE = '23:00'
const DE_MADRUGADA = '05:00'
const MADRUGON = '08:00'
const diaAntes = (dia) => new Date(Date.parse(`${dia}T00:00:00Z`) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

// Cómo tiene el viaje hoy a todo el grupo: [{ cambio, motivo }], con los cambios de avatar/cambios.js.
export function comoVaElDia(viaje, { actividades = [], transportes = [], tiempo = null }, hoy = fechaDeHoy()) {
  if (hoy < viaje.fecha_inicio || hoy > viaje.fecha_fin) return []
  const horas = [
    ...actividades.map(({ fecha, hora }) => [fecha, hora]),
    ...transportes.map(({ fecha_salida, hora_salida }) => [fecha_salida, hora_salida]),
  ].filter(([, hora]) => hora)
  const hay = (dia, cumple) => horas.some(([fecha, hora]) => fecha === dia && cumple(hora))
  const va = []
  if (tiempo?.tipo === 'nieve' || tiempo?.max <= 8) va.push({ cambio: 'abrigo', motivo: 'Hoy hace un frío que pela' })
  else if (['lluvia', 'tormenta'].includes(tiempo?.tipo) && (tiempo.lluvia ?? 100) >= 50)
    va.push({ cambio: 'chubasquero', motivo: 'Hoy toca mojarse' })
  else if (tiempo?.max >= 30) va.push({ cambio: 'calor', motivo: `Hoy, ${tiempo.max}° a la sombra` })
  if (hay(diaAntes(hoy), (hora) => hora >= DE_NOCHE) || hay(hoy, (hora) => hora < DE_MADRUGADA))
    va.push({ cambio: 'ojeras', motivo: 'Anoche se alargó la cosa' })
  else if (hay(hoy, (hora) => hora < MADRUGON)) va.push({ cambio: 'ojeras', motivo: 'Menudo madrugón' })
  return va
}
