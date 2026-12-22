// Las fechas viajan como 'AAAA-MM-DD'. Se tratan siempre en UTC para que no cambien de día.
const DIA = 24 * 60 * 60 * 1000
const enUtc = (fecha) => new Date(`${fecha}T00:00:00Z`)

const conAno = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const corta = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export const rango = (inicio, fin) => conAno.formatRange(enUtc(inicio), enUtc(fin))
export const diaCorto = (fecha) => corta.format(enUtc(fecha))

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
