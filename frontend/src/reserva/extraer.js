// Saca de una confirmación de Booking o de Airbnb (en español o en inglés) los datos que
// necesita el grupo. Lo que no se reconoce se queda sin rellenar: nunca se inventa.
// Los datos de pago no se buscan.

// Minúsculas y sin tildes. Conserva la longitud, para poder recortar del texto original.
export const llano = (texto) =>
  texto.replace(/./gu, (letra) => letra.normalize('NFD')[0].toLowerCase()[0] ?? letra)

const ETIQUETAS = {
  direccion: /^(direccion|address|ubicacion|location)\b/,
  entrada: /^(fecha de |hora de )?(entrada|llegada|check-?in|arrival)\b/,
  salida: /^(fecha de |hora de )?(salida|check-?out|departure)\b/,
  numero:
    /^(n[uo]mero de (la )?(confirmacion|reserva)|codigo de (la )?(confirmacion|reserva)|(confirmation|booking|reservation) (number|code))\b/,
  pin: /^(codigo pin|pin code|pin)\b/,
  nombre: /^(nombre del (alojamiento|hotel)|alojamiento|property( name)?|hotel)(?= ?:|$)/,
  total: /^(precio total|importe total|precio final|total price|total)\b( ?\([a-z]{3}\))?/,
  precio: /^(precio|price)\b/,
}
const OTRAS =
  /^(telefono|phone|tel|coordenadas|gps|unidades|noches|units|nights|habitaciones|rooms|huesped(es)?|viajeros|guests?|email|correo|pago|payment|condiciones|normas|anfitrion|host|como llegar|get(ting)? there)\b/
const esEtiqueta = (texto) => {
  const plano = llano(texto)
  return OTRAS.test(plano) || Object.values(ETIQUETAS).some((patron) => patron.test(plano))
}

const MESES = 'ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic'.split('|')
const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec'.split('|')
const MES = `(${[...new Set([...MESES, ...MONTHS])].join('|')})[a-z]*\\.?`
const numeroDeMes = (mes) => Math.max(MESES.indexOf(mes), MONTHS.indexOf(mes)) + 1
// Una fecha escrita de cualquiera de las formas que entiende leerFecha, con su año
export const FECHA = new RegExp(
  `\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}[/.]\\d{1,2}[/.]\\d{4}\\b|\\b\\d{1,2} ?(?:de )?${MES},? (?:de )?\\d{4}\\b`,
)
export const DINERO = /(?:€|£|\$|\b(?:eur|usd|gbp|chf)\b)\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|£|\$|(?:eur|usd|gbp|chf)\b)/

const enIso = (ano, mes, dia) => {
  const fecha = new Date(Date.UTC(ano, mes - 1, dia))
  return fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === Number(dia) ? fecha.toISOString().slice(0, 10) : null
}

// Booking no siempre pone el año: se toma el que deja la fecha más cerca del viaje.
function conAno(ano, mes, dia, viaje) {
  if (ano) return enIso(ano, mes, dia)
  const ida = new Date(viaje.fecha_inicio)
  return [-1, 0, 1]
    .map((mas) => enIso(ida.getUTCFullYear() + mas, mes, dia))
    .filter(Boolean)
    .sort((a, b) => Math.abs(new Date(a) - ida) - Math.abs(new Date(b) - ida))[0]
}

export function leerFecha(texto, viaje) {
  const plano = llano(texto)
  let m = plano.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (m) return enIso(m[1], m[2], m[3])
  m = plano.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/)
  if (m) return enIso(m[3], m[2], m[1])
  m = plano.match(new RegExp(`\\b(\\d{1,2}) ?(?:de )?${MES}(?:,? (?:de )?(\\d{4})\\b(?!:))?`))
  if (m) return conAno(m[3], numeroDeMes(m[2]), m[1], viaje)
  m = plano.match(new RegExp(`\\b${MES} (\\d{1,2})\\b(?!:)(?:,? (\\d{4})\\b)?`))
  if (m) return conAno(m[3], numeroDeMes(m[1]), m[2], viaje)
  return null
}

export function leerHoras(texto) {
  return [...llano(texto).matchAll(/\b(\d{1,2})[:.](\d{2})(?: ?([ap])\.? ?m\b)?/g)]
    .map(([, h, min, mitad]) => [mitad ? (Number(h) % 12) + (mitad === 'p' ? 12 : 0) : Number(h), min])
    .filter(([h, min]) => h < 24 && min < 60)
    .map(([h, min]) => `${String(h).padStart(2, '0')}:${min}`)
}

// Lo que hay debajo de una celda, sin salirse de su columna.
function columna(lineas, i, j, esOtra = esEtiqueta) {
  const linea = lineas[i]
  const izquierda = j > 0 ? (linea[j - 1].x2 + linea[j].x) / 2 : -Infinity
  const derecha = j < linea.length - 1 ? (linea[j].x2 + linea[j + 1].x) / 2 : Infinity
  const celdas = []
  let y = linea[j].y
  for (const siguiente of lineas.slice(i + 1, i + 9)) {
    const celda = siguiente.find((c) => (c.x + c.x2) / 2 > izquierda && (c.x + c.x2) / 2 < derecha)
    if (siguiente[0].pagina !== linea[j].pagina || y - siguiente[0].y > 60) break
    if (!celda) continue
    if (esOtra(celda.texto)) break
    celdas.push(celda)
    y = celda.y
  }
  return celdas
}

// Todos los sitios donde aparece una etiqueta, con las celdas de su valor: detrás de los dos
// puntos, en la celda de la derecha o debajo.
export function valores(lineas, patron, esOtra = esEtiqueta) {
  const encontrados = []
  lineas.forEach((linea, i) =>
    linea.forEach((celda, j) => {
      const m = llano(celda.texto).match(patron)
      if (!m) return
      const resto = celda.texto.slice(m[0].length).replace(/^[\s:·-]+/, '')
      const vecina = linea[j + 1]
      const debajo = columna(lineas, i, j, esOtra)
      if (resto) encontrados.push([{ ...celda, texto: resto }, ...debajo])
      else if (vecina && !esOtra(vecina.texto)) encontrados.push([vecina, ...columna(lineas, i, j + 1, esOtra)])
      else encontrados.push(debajo)
    }),
  )
  return encontrados.filter((celdas) => celdas.length > 0)
}

// Primeras líneas de un valor que ocupa varias: las que van seguidas.
function parrafo(celdas, maximo) {
  const seguidas = [celdas[0]]
  for (const celda of celdas.slice(1, maximo)) {
    const anterior = seguidas.at(-1)
    if (anterior.y - celda.y > anterior.alto * 1.8 || esEtiqueta(celda.texto)) break
    seguidas.push(celda)
  }
  return seguidas.map((celda) => celda.texto).join(' ')
}

// Solo sirve la página pública del alojamiento, sin lo que va detrás de '?': los demás enlaces
// de la confirmación abren la reserva y a veces llevan la clave dentro.
function enlacePublico(enlaces) {
  for (const enlace of enlaces) {
    const url = URL.canParse(enlace) ? new URL(enlace) : null
    if (!url || !/^https?:$/.test(url.protocol)) continue
    const booking = /(^|\.)booking\.com$/.test(url.hostname) && /^\/hotel\/[a-z]{2}\/[^/]+\.html$/.test(url.pathname)
    const airbnb = /(^|\.)airbnb\.[a-z.]{2,6}$/.test(url.hostname) && /^\/rooms\/\d+$/.test(url.pathname)
    if (booking || airbnb) return `https://${url.hostname}${url.pathname}`
  }
  return null
}

function leerSitio(plano, enlaces) {
  const todo = `${plano} ${enlaces.join(' ').toLowerCase()}`
  const veces = (nombre) => todo.split(nombre).length - 1
  const [booking, airbnb] = [veces('booking.com'), veces('airbnb')]
  if (booking === airbnb) return null
  return booking > airbnb ? 'booking' : 'airbnb'
}

function leerNombre(lineas) {
  for (const linea of lineas) {
    for (const { texto } of linea) {
      const m = llano(texto).match(/^(?:tu reserva en|your (?:booking|reservation|stay) at) (.+?)(?= esta confirmad| is confirmed|[.!]|$)/)
      if (m) return texto.slice(m[0].length - m[1].length, m[0].length)
    }
  }
  const escrito = valores(lineas, ETIQUETAS.nombre)[0]
  if (escrito) return escrito[0].texto
  // En Booking el nombre es el título que va justo encima de la dirección
  for (let i = 1; i < lineas.length; i++) {
    const direccion = lineas[i].find((celda) => ETIQUETAS.direccion.test(llano(celda.texto)))
    if (!direccion) continue
    const encima = lineas[i - 1].find((celda) => Math.abs(celda.x - direccion.x) < 20)
    if (encima && encima.pagina === direccion.pagina && !esEtiqueta(encima.texto) && /[a-z]{3}/i.test(encima.texto)) {
      return encima.texto
    }
  }
  return null
}

function leerDesayuno(plano) {
  if (/desayuno no (esta )?inclu|no incluye (el )?desayuno|breakfast (is )?not included|sin desayuno|no se incluye ninguna comida|no meal|desayuno (cuesta|disponible por)|breakfast costs/.test(plano)) {
    return false
  }
  if (/desayuno (esta )?inclu|incluye (el )?desayuno|con desayuno|breakfast (is )?included|includes breakfast/.test(plano)) return true
  return null
}

function leerCancelacion(lineas) {
  const patron = /cancelacion gratuita|cancela(r|cion)? gratis|cancelar (la reserva )?(gratis|sin coste)|free cancellation|cancel for free|no reembolsable|non-refundable/
  for (let i = 0; i < lineas.length; i++) {
    const j = lineas[i].findIndex((celda) => patron.test(llano(celda.texto)))
    if (j < 0) continue
    const seguido = parrafo([lineas[i][j], ...columna(lineas, i, j)], 3).replace(/^[^:.]{0,40}: /, '')
    const punto = seguido.search(/\.(\s|$)/)
    return punto > 0 ? seguido.slice(0, punto + 1) : seguido
  }
  return null
}

// Último día completo en el que aún se puede cancelar gratis. «Antes del 10» o «el 10 a las 00:00»
// es el 9: ante la duda, mejor avisar un día antes que tarde.
export function leerPlazo(cancelacion, viaje) {
  const plano = llano(cancelacion ?? '')
  const m = /gratis|gratuit|sin coste|free/.test(plano) && plano.match(/\b(hasta|until|antes del?|before)\b/)
  if (!m) return null
  const resto = cancelacion.slice(m.index + m[0].length)
  const fecha = leerFecha(resto, viaje)
  if (!fecha) return null
  const hora = leerHoras(resto)[0]
  const sinEseDia = hora ? hora === '00:00' : /^(antes|before)/.test(m[0])
  return sinEseDia ? new Date(Date.parse(fecha) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10) : fecha
}

function leerPrecio(lineas) {
  for (const patron of [ETIQUETAS.total, ETIQUETAS.precio]) {
    for (const celdas of valores(lineas, patron)) {
      const texto = celdas.slice(0, 2).map((celda) => celda.texto).join(' ')
      const m = llano(texto).match(DINERO)
      if (m) return texto.slice(m.index, m.index + m[0].length).replace(/[.,]$/, '')
    }
  }
  return null
}

// { lineas, enlaces } de leerPdf → solo los campos del alojamiento que se han reconocido.
export function extraerReserva({ lineas, enlaces = [] }, viaje) {
  const texto = lineas.map((linea) => linea.map((celda) => celda.texto).join('  ')).join('\n')
  const plano = llano(texto)
  const enTexto = (patron) => {
    const m = plano.match(patron)
    return m ? texto.slice(m.index, m.index + m[0].length).slice(m[0].length - m.at(-1).length).trim() : null
  }
  const primero = (patron, leer) => {
    for (const celdas of valores(lineas, patron)) {
      const valor = leer(celdas.slice(0, 6).map((celda) => celda.texto).join(' '))
      if (valor) return valor
    }
    return null
  }

  let entrada = primero(ETIQUETAS.entrada, (t) => leerFecha(t, viaje))
  let salida = primero(ETIQUETAS.salida, (t) => leerFecha(t, viaje))
  if (!entrada || !salida) {
    // «12 – 14 feb 2027» o «12 feb – 14 mar 2027»
    const m = plano.match(new RegExp(`\\b(\\d{1,2}) ?(?:de )?(?:${MES})? ?[-–—a] ?(\\d{1,2}) (?:de )?${MES}(?:,? (?:de )?(\\d{4}))?`))
    if (m) {
      const fin = conAno(m[5], numeroDeMes(m[4]), m[3], viaje)
      const mesInicio = numeroDeMes(m[2] ?? m[4])
      let inicio = fin && enIso(Number(fin.slice(0, 4)), mesInicio, m[1])
      if (inicio > fin) inicio = enIso(Number(fin.slice(0, 4)) - 1, mesInicio, m[1])
      entrada = inicio
      salida = fin
    }
  }
  if (entrada && salida && salida <= entrada) salida = null

  const direccion = valores(lineas, ETIQUETAS.direccion)[0]
  const nombre = leerNombre(lineas)
  const habitacion = lineas
    .flat()
    .find(
      (celda) =>
        /^(habitacion|apartamento|estudio|suite|cama en|alojamiento entero|casa|loft|(double|twin|triple|single|deluxe|standard|superior|entire|private) )\b/.test(llano(celda.texto)) &&
        celda.texto.length > 8 &&
        celda.texto.length < 90 &&
        !celda.texto.includes(':') &&
        !DINERO.test(llano(celda.texto)) &&
        celda.texto !== nombre,
    )

  const cancelacion = leerCancelacion(lineas)?.slice(0, 300)
  const plazo = leerPlazo(cancelacion, viaje)

  const datos = {
    sitio: leerSitio(plano, enlaces),
    nombre: nombre?.slice(0, 120),
    direccion: direccion && parrafo(direccion, 3).slice(0, 250),
    enlace_reserva: enlacePublico(enlaces),
    fecha_entrada: entrada,
    fecha_salida: salida,
    hora_entrada: primero(ETIQUETAS.entrada, (t) => leerHoras(t)[0]),
    // «07:00 - 11:00»: lo que importa es hasta cuándo se puede salir
    hora_salida: primero(ETIQUETAS.salida, (t) => leerHoras(t).at(-1)),
    numero_reserva: primero(ETIQUETAS.numero, (t) => t.match(/\b(?=[A-Z0-9.-]*\d)[A-Z0-9][A-Z0-9.-]{5,38}\b/)?.[0]),
    pin: primero(ETIQUETAS.pin, (t) => t.match(/^\d{4,6}\b/)?.[0]) ?? enTexto(/\bpin(?: code)?\s*:?\s*(\d{4,6})\b/),
    habitacion: habitacion?.texto,
    huespedes: enTexto(
      /\b(\d{1,2} (?:adultos?|huesped(?:es)?|viajeros?|personas?|adults?|guests?)\b(?:(?:,| y| and)? \d{1,2} (?:ninos?|bebes?|child(?:ren)?|infants?)\b)*)/,
    ),
    desayuno: leerDesayuno(plano),
    cancelar_hasta: plazo && plazo <= (entrada ?? viaje.fecha_inicio) ? plazo : null,
    cancelacion,
    precio: leerPrecio(lineas),
    telefono: enTexto(/\b(?:telefono|phone|tel)\.?\s*:?\s*(\+?\d[\d ()-]{6,24}\d)/),
  }
  return Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor !== null && valor !== undefined && valor !== ''))
}
