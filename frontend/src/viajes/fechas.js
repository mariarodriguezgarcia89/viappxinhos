// Las fechas viajan como 'AAAA-MM-DD'. Se tratan siempre en UTC para que no cambien de día.
const DIA = 24 * 60 * 60 * 1000
const enUtc = (fecha) => new Date(`${fecha}T00:00:00Z`)

const conAno = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const corta = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export const rango = (inicio, fin) => conAno.formatRange(enUtc(inicio), enUtc(fin))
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

export const haTerminado = (viaje) => enUtc(viaje.fecha_fin) < hoy()

export function cuentaAtras(viaje) {
  if (haTerminado(viaje)) return 'Terminado'
  const dias = Math.round((enUtc(viaje.fecha_inicio) - hoy()) / DIA)
  if (dias <= 0) return 'En marcha'
  return dias === 1 ? 'Mañana' : `Faltan ${dias} días`
}
