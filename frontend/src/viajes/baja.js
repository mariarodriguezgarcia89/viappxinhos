// Qué pasa con un viaje si alguien se baja, o qué queda pendiente si ya se ha bajado.
import { euros } from './dinero.js'
import { diasHasta } from './fechas.js'

const plazoDe = ({ cancelar_hasta: hasta }) => (!hasta ? 'sin-fecha' : diasHasta(hasta) >= 0 ? 'a-tiempo' : 'tarde')
const ORDEN = ['a-tiempo', 'tarde', 'sin-fecha']

// El alojamiento es de todo el grupo; de los transportes, solo en los que va o iba.
export function reservasQueCambian({ viaje, persona, alojamientos, transportes }) {
  const iba = viaje.bajas?.find(({ id }) => id === persona.id)?.transportes
  const va = (transporte) => (iba ? iba.includes(transporte.id) : transporte.viajeros.includes(persona.id))
  const resumir = (reserva, nombre, tipo) => ({
    id: reserva.id,
    nombre,
    tipo,
    plazo: plazoDe(reserva),
    cancelar_hasta: reserva.cancelar_hasta,
    reservado_por: reserva.reservado_por,
  })
  return [
    ...alojamientos.map((a) => resumir(a, a.nombre, 'alojamiento')),
    ...transportes.filter(va).map((t) => resumir(t, `${t.origen} → ${t.destino}`, t.tipo)),
  ].sort((a, b) => ORDEN.indexOf(a.plazo) - ORDEN.indexOf(b.plazo))
}

// Los gastos en los que tiene parte y entre cuántos se quedarían. Con 'resto' a cero, es solo suyo.
export const gastosConSuParte = (gastos, persona) =>
  gastos
    .filter((gasto) => !gasto.es_pago && gasto.entre.includes(persona.id))
    .map(({ id, concepto, centimos, entre }) => ({
      id,
      concepto,
      parte: Math.round(centimos / entre.length),
      resto: entre.filter((otra) => otra !== persona.id),
    }))

// Lo que pondría de más cada persona si el resto se queda con su parte: { menos, mas }, iguales si es
// lo mismo para todo el mundo.
export function deMas(gastos) {
  const suma = new Map()
  for (const { parte, resto } of gastos) {
    for (const id of resto) suma.set(id, (suma.get(id) ?? 0) + parte / resto.length)
  }
  const partes = [...suma.values()].map(Math.round)
  return partes.length ? { menos: Math.min(...partes), mas: Math.max(...partes) } : { menos: 0, mas: 0 }
}

// Alojamientos con precio que nadie ha pasado a los gastos: a cuánto salía por cabeza y a cuánto sale.
export function porCabeza({ viaje, gastos, alojamientos }) {
  const estaba = viaje.participantes.length
  const apuntadas = new Set(gastos.map(({ reserva_id }) => reserva_id))
  return alojamientos
    .filter((a) => euros(a.precio) > 0 && !apuntadas.has(a.id))
    .map((a) => ({ id: a.id, nombre: a.nombre, antes: euros(a.precio) / estaba, ahora: euros(a.precio) / (estaba - 1) }))
}
