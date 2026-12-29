// Saca de un billete de avión, tren, autobús o barco lo que necesita el grupo. Cada compañía hace los
// suyos a su manera, así que solo se rellena lo que se reconoce con claridad. No se buscan ni el DNI
// ni los datos de pago. Si el billete es de ida y vuelta, lee el primer trayecto.
import { DINERO, FECHA, leerFecha, leerHoras, llano, valores } from './extraer.js'

const COMPANIAS = {
  avion: ['Ryanair', 'Vueling', 'Iberia Express', 'Iberia', 'easyJet', 'TAP Air Portugal', 'Air Europa', 'Binter', 'Volotea', 'Wizz Air', 'Transavia', 'Lufthansa', 'Air France', 'KLM', 'British Airways', 'Austrian', 'Eurowings', 'ITA Airways', 'Swiss', 'Norwegian'],
  tren: ['Renfe', 'Ouigo', 'Iryo', 'Comboios de Portugal', 'Trenitalia', 'Italo', 'SNCF', 'Deutsche Bahn', 'Eurostar', 'ÖBB'],
  autobus: ['FlixBus', 'ALSA', 'Monbus', 'BlaBlaCar Bus', 'Autna', 'Avanza', 'Rede Expressos', 'Socibus', 'Arriva', 'Daibus'],
  barco: ['Baleària', 'Trasmed', 'Naviera Armas', 'Fred. Olsen', 'Grimaldi', 'Naviera Mar de Ons'],
}
const PALABRAS = {
  avion: /\b(vuelos?|flights?|embarque|boarding|aeropuerto|airport)\b/g,
  tren: /\b(tren|train|ave|avlo|alvia|avant|via libre|railway)\b/g,
  autobus: /\b(autobus(es)?|autocar|bus|coach)\b/g,
  barco: /\b(ferry|barco|buque|catamaran|naviera)\b/g,
}

const ETIQUETAS = {
  origen: /^(origen|desde|from|estacion de origen|ciudad de origen)\b/,
  destino: /^(destino|hasta|estacion de destino|ciudad de destino|to)\b(?! )/,
  salida: /^(hora de |fecha de )?(salida|departure|departs|depart)\b/,
  llegada: /^(hora de |fecha de )?(llegada|arrival|arrives|arrive)\b/,
  fecha: /^(fecha( del? (viaje|salida|vuelo|ida))?|date|travel date|dia)\b/,
  localizador:
    /^((codigo |numero )?(del? )?(la )?(localizador|reserva|confirmacion)( de (la )?reserva)?|codigo de (reserva|confirmacion)|(booking|reservation|confirmation) (reference|code|number|ref)|pnr|record locator)\b/,
  numero: /^((numero (de|del) )?(vuelo|tren|servicio|linea|bus|autobus)|flight( (number|no))?|train( (number|no))?|service)\b/,
  punto: /^(parada( de (salida|origen))?|lugar de salida|punto de (salida|recogida|encuentro)|estacion de salida|departure (stop|station|point)|bus stop)\b/,
  total: /^(precio total|importe total|total price|total pagado|total|importe|precio|price)\b( ?\([a-z]{3}\))?/,
}
const OTRAS =
  /^(asiento|seat|coche|coach|car|clase|class|tarifa|fare|puerta|gate|terminal|anden|platform|darsena|via|pasajeros?|viajeros?|passengers?|nombre|name|dni|documento|equipaje|baggage|duracion|duration|email|telefono|embarque|boarding)\b/
const esEtiqueta = (texto) => {
  const plano = llano(texto).trim()
  return OTRAS.test(plano) || Object.values(ETIQUETAS).some((patron) => patron.test(plano))
}

const FLECHA = /\s*(?:→|➔|➜|⟶|>|–|—| - )\s*/
const limpio = (texto) =>
  texto
    .replace(/\b\d{1,2}[:.]\d{2}\b.*$/, '') // «Vigo 08:58»
    .replace(/^[\s:·,-]+|[\s:·,-]+$/g, '')
    .slice(0, 120)
const pareceLugar = (texto) =>
  /^\p{Lu}/u.test(texto) && /\p{L}{3}/u.test(texto) && texto.length <= 60 && !/\d{3}/.test(texto) && !esEtiqueta(texto)

function leerCompania(plano) {
  let mejor = null
  for (const [tipo, nombres] of Object.entries(COMPANIAS)) {
    for (const nombre of nombres) {
      const veces = plano.match(new RegExp(`\\b${llano(nombre).replace(/\./g, '\\.')}\\b`, 'g'))?.length ?? 0
      if (veces > (mejor?.veces ?? 0)) mejor = { tipo, compania: nombre, veces }
    }
  }
  return mejor
}

function leerTipo(plano) {
  const veces = Object.entries(PALABRAS).map(([tipo, patron]) => [tipo, plano.match(patron)?.length ?? 0])
  const [tipo, cuantas] = veces.sort((a, b) => b[1] - a[1])[0]
  return cuantas > 0 ? tipo : null
}

// «Vigo → Oporto», «Santiago (SCQ) - Viena (VIE)»
function leerTrayecto(lineas) {
  for (const linea of lineas) {
    for (const celda of linea) {
      const partes = celda.texto.replace(/^(ida|vuelta|outbound|trayecto|route|ruta)\s*:?\s+/i, '').split(FLECHA)
      if (partes.length !== 2) continue
      const [origen, destino] = partes.map(limpio)
      const conCodigos = partes.every((parte) => /\([A-Z]{3}\)/.test(parte))
      const conFlecha = /→|➔|➜|⟶/.test(celda.texto)
      if ((conCodigos || conFlecha) && pareceLugar(origen) && pareceLugar(destino)) return { origen, destino }
    }
  }
  return {}
}

// { lineas } de leerPdf → solo los campos del transporte que se han reconocido.
export function extraerBillete({ lineas }, viaje) {
  const texto = lineas.map((linea) => linea.map((celda) => celda.texto).join('  ')).join('\n')
  const plano = llano(texto)
  const primero = (patron, leer, celdasQueMirar = 4) => {
    for (const celdas of valores(lineas, patron, esEtiqueta)) {
      const valor = leer(celdas.slice(0, celdasQueMirar).map((celda) => celda.texto).join(' '), celdas)
      if (valor) return valor
    }
    return null
  }
  const lugar = (_, [celda]) => {
    const valor = limpio(celda.texto)
    return pareceLugar(valor) ? valor : null
  }

  const compania = leerCompania(plano)
  const tipo = compania?.tipo ?? leerTipo(plano)
  const trayecto = leerTrayecto(lineas)
  const fechaSuelta = () => {
    const m = plano.match(FECHA)
    return m && leerFecha(texto.slice(m.index, m.index + m[0].length), viaje)
  }
  const fecha_salida =
    primero(ETIQUETAS.salida, (t) => leerFecha(t, viaje)) ??
    primero(ETIQUETAS.fecha, (t) => leerFecha(t, viaje)) ??
    fechaSuelta()
  const fecha_llegada = primero(ETIQUETAS.llegada, (t) => leerFecha(t, viaje))
  const vuelo = tipo === 'avion' ? texto.match(/\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z]) ?\d{3,4}\b/)?.[0] : null

  const datos = {
    tipo,
    compania: compania?.compania,
    numero: primero(ETIQUETAS.numero, (t) => t.match(/\b(?=[A-Z0-9 ]*\d)[A-Z0-9]{1,3} ?\d{1,5}\b/)?.[0]) ?? vuelo,
    origen: trayecto.origen ?? primero(ETIQUETAS.origen, lugar),
    destino: trayecto.destino ?? primero(ETIQUETAS.destino, lugar),
    fecha_salida,
    hora_salida: primero(ETIQUETAS.salida, (t) => leerHoras(t)[0]),
    fecha_llegada: fecha_llegada && fecha_salida && fecha_llegada >= fecha_salida ? fecha_llegada : null,
    hora_llegada: primero(ETIQUETAS.llegada, (t) => leerHoras(t)[0]),
    punto_salida: primero(ETIQUETAS.punto, (_, [celda]) => celda.texto.slice(0, 250)),
    localizador: primero(ETIQUETAS.localizador, (t) => t.match(/\b[A-Z0-9]{5,12}\b/)?.[0]),
    precio: primero(ETIQUETAS.total, (t) => {
      const m = llano(t).match(DINERO)
      return m && t.slice(m.index, m.index + m[0].length).replace(/[.,]$/, '')
    }),
  }
  return Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor))
}
