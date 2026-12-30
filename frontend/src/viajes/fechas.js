// Las fechas viajan como 'AAAA-MM-DD'. Se tratan siempre en UTC para que no cambien de día.
const DIA = 24 * 60 * 60 * 1000
const enUtc = (fecha) => new Date(`${fecha}T00:00:00Z`)

const conAno = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const corta = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export const rango = (inicio, fin) => conAno.formatRange(enUtc(inicio), enUtc(fin))
const enPartes = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })

// { weekday: 'viernes', day: '14', month: 'may' }, para la hoja de calendario del itinerario
export const partesDelDia = (fecha) =>
  Object.fromEntries(enPartes.formatToParts(enUtc(fecha)).map(({ type, value }) => [type, value]))
export const diaCorto = (fecha) => corta.format(enUtc(fecha))

// Todos los días del viaje más los que tengan algo apuntado fuera de esas fechas (por ejemplo,
// si luego se acortó). En viajes de más de un mes, solo los días con algo apuntado.
export function diasDelViaje(viaje, fechasConAlgo) {
  const dias = new Set(fechasConAlgo)
  const [inicio, fin] = [enUtc(viaje.fecha_inicio).getTime(), enUtc(viaje.fecha_fin).getTime()]
  if ((fin - inicio) / DIA <= 31) {
    for (let dia = inicio; dia <= fin; dia += DIA) dias.add(new Date(dia).toISOString().slice(0, 10))
  }
  return [...dias].sort()
}

// Día 1, 2, 3… o null si cae fuera de las fechas del viaje.
export const numeroDeDia = (viaje, fecha) =>
  fecha < viaje.fecha_inicio || fecha > viaje.fecha_fin
    ? null
    : Math.round((enUtc(fecha) - enUtc(viaje.fecha_inicio)) / DIA) + 1

// Hoy según el calendario de quien usa la app
function hoy() {
  const ahora = new Date()
  return Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
}

// Hoy como 'AAAA-MM-DD'
export const fechaDeHoy = () => new Date(hoy()).toISOString().slice(0, 10)

export const diasHasta = (fecha) => Math.round((enUtc(fecha) - hoy()) / DIA)

// 'solo hoy', 'hasta mañana' o 'hasta el jue, 31 dic (3 días)'
export function plazo(fecha) {
  const dias = diasHasta(fecha)
  if (dias === 0) return 'solo hoy'
  return dias === 1 ? 'hasta mañana' : `hasta el ${diaCorto(fecha)} (${dias}\u00a0días)`
}

export const haTerminado = (viaje) => enUtc(viaje.fecha_fin) < hoy()

export function cuentaAtras(viaje) {
  if (haTerminado(viaje)) return 'Terminado'
  const dias = diasHasta(viaje.fecha_inicio)
  if (dias <= 0) return 'En marcha'
  return dias === 1 ? 'Mañana' : `Faltan ${dias} días`
}

const relativa = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

// 'hace 5 minutos', 'ayer'… a partir de una fecha con hora
export function haceCuanto(momento) {
  const minutos = Math.round((new Date(momento) - Date.now()) / 60000)
  if (minutos >= 0) return 'ahora'
  if (minutos > -60) return relativa.format(minutos, 'minute')
  if (minutos > -60 * 24) return relativa.format(Math.round(minutos / 60), 'hour')
  return relativa.format(Math.round(minutos / (60 * 24)), 'day')
}

// Actividades y transportes de un día, juntos y por hora. Los que no la tienen, al final.
export function planesDelDia(dia, actividades, transportes) {
  const planes = [
    ...transportes.filter((t) => t.fecha_salida === dia).map((transporte) => ({ hora: transporte.hora_salida, transporte })),
    ...actividades.filter(({ fecha }) => fecha === dia).map((actividad) => ({ hora: actividad.hora, actividad })),
  ]
  return planes.sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'))
}
