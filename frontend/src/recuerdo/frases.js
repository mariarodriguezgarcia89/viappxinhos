// Lo que cuentan la postal, el álbum y la revista. Sale de los datos del viaje y de unas cuantas frases
// hechas. Con la misma semilla salen siempre las mismas: «Otra versión» solo cambia el número.
import { PREMIOS } from '../premios/premios.js'
import { enEuros } from '../viajes/dinero.js'
import { numeroDeDia } from '../viajes/fechas.js'
import { quienEs } from '../viajes/personas.js'
import { TRANSPORTES } from '../viajes/transportes.js'

const NUMEROS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce']
export const enLetra = (n) => NUMEROS[n] ?? String(n)
export const ciudadDe = (destino) => destino.split(',')[0].trim() || destino
// Sin decimales si no hacen falta: 34 €, 12,50 €
export const dinero = (centimos) => enEuros(centimos).replace(/,00(?=\s)/, '')
const contar = (n, uno, varios) => `${enLetra(n)} ${n === 1 ? uno : varios}`
const alEmpezar = (texto) => texto[0].toUpperCase() + texto.slice(1)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const diaYMes = (fecha) => `${Number(fecha.slice(8))} ${MESES[fecha.slice(5, 7) - 1]}`

// Al azar, pero repetible: elige(lista) da una y baraja(lista), todas en otro orden
export function azar(semilla) {
  let estado = [...semilla].reduce((suma, letra) => (Math.imul(suma, 31) + letra.codePointAt(0)) | 0, 7)
  const tirar = () => {
    estado = (estado + 0x6d2b79f5) | 0
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
  const elige = (lista) => lista[Math.floor(tirar() * lista.length)]
  const baraja = (lista) => {
    const copia = [...lista]
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(tirar() * (i + 1))
      ;[copia[i], copia[j]] = [copia[j], copia[i]]
    }
    return copia
  }
  return { tirar, elige, baraja }
}

// Qué hizo quien se llevó cada premio, para seguir a su nombre
const HAZANAS = {
  tarde: 'llegó tarde hasta a desayunar',
  queja: 'se quejó con calor, con frío y con hambre',
  restaurante: 'eligió el peor restaurante',
  perdida: 'dijo «es por aquí» y no era',
  siesta: 'durmió en cualquier sitio y postura',
  maleta: 'llevó ropa para tres meses',
  ronda: 'no quiso irse nunca a dormir',
}

// Los premios dados: [{ ...premio, ganan: [personas] }]
export const premiosDe = (viaje, premios) =>
  premios?.abiertos
    ? PREMIOS.map((premio) => ({
        ...premio,
        ganan: (premios.resultados?.[premio.id]?.ganan ?? []).map((id) => quienEs(viaje, id)).filter(Boolean),
      })).filter(({ ganan }) => ganan.length > 0)
    : []

// Con un empate no se puede decir «Ana llegó tarde»
const hazanas = (dados) =>
  dados.filter(({ id, ganan }) => HAZANAS[id] && ganan.length === 1).map(({ id, ganan }) => ({ id, quien: ganan[0], que: HAZANAS[id] }))

// Quien más debe, si pasa de un euro: { quien, centimos }
export function quienMasDebe(viaje, saldos = {}) {
  const [peor] = viaje.participantes.toSorted((a, b) => (saldos[a.id] ?? 0) - (saldos[b.id] ?? 0))
  const debe = -(saldos[peor?.id] ?? 0)
  return debe >= 100 ? { quien: peor, centimos: debe } : null
}

const juntar = new Intl.ListFormat('es')
const QUE_TAL = {
  monumento: (t) => [`${t}: impresionante. Nosotros, en peor estado.`, `${t} lleva siglos en pie; a nosotros nos costó una tarde.`],
  museo: (t) => [`De ${t} recordamos sobre todo los bancos para sentarse.`, `${t}: mucho arte y pocas sillas.`],
  restaurante: (t) => [`Lo de «${t}» todavía lo estamos digiriendo.`, `Si alguien pregunta por «${t}», no fuimos nosotros.`],
  tour: (t) => [`En «${t}» nadie escuchó la explicación.`, `«${t}» nos lo sabemos de memoria. Más o menos.`],
  sitio_interes: (t) => [`En «${t}» hicimos cien fotos y ninguna recta.`, `«${t}» es más bonito que en las fotos. Que en las nuestras, seguro.`],
  otro: (t) => [`Y lo de «${t}» queda entre nosotros.`, `De «${t}» solo hay una versión oficial, y es mentira.`],
}

// La carta del dorso de la postal: { saludo, texto, despedida }
export function carta({ viaje, actividades = [], fotos = [], total = 0, saldos, premios }, { version = 0, deudas = true } = {}) {
  const { elige, baraja } = azar(`${viaje.id}-carta-${version}`)
  const n = viaje.participantes.length
  const dias = numeroDeDia(viaje, viaje.fecha_fin)
  const dados = premiosDe(viaje, premios)
  const frases = []
  if (n > 1 && !viaje.bajas?.length) {
    frases.push(
      elige([
        `Salimos ${enLetra(n)} y volvimos ${enLetra(n)}, que ya es un milagro.`,
        `Fuimos ${enLetra(n)} y seguimos hablándonos. De momento.`,
      ]),
    )
  }
  const hubo = [
    actividades.length > 0 && contar(actividades.length, 'plan', 'planes'),
    fotos.length > 0 && (fotos.length === 1 ? 'una foto' : `${enLetra(fotos.length)} fotos`),
    total > 0 && `${dinero(total)}${n > 1 ? ' entre todo el grupo' : ''}`,
  ].filter(Boolean)
  const cuanto = `En ${dias === 1 ? 'un día' : `${enLetra(dias)} días`}`
  if (hubo.length > 0) frases.push(`${cuanto} cayeron ${juntar.format(hubo)}.`)

  const moroso = deudas && quienMasDebe(viaje, saldos)
  // Quien debe ya sale después: que no se lleve dos frases
  const deQuien = hazanas(dados).filter(({ quien }) => quien.id !== moroso?.quien?.id)
  const hechas = baraja(deQuien).slice(0, 2).map(({ quien, que }) => `${quien.nombre} ${que}`)
  if (moroso) hechas.push(`${moroso.quien.nombre} todavía debe ${dinero(moroso.centimos)}`)
  if (hechas.length > 0) frases.push(`${alEmpezar(juntar.format(hechas))}.`)

  if (actividades.length > 0) {
    const plan = elige(actividades)
    frases.push(elige(QUE_TAL[plan.tipo](plan.titulo)))
  }
  const alma = dados.find(({ id }) => id === 'alma')
  if (alma?.ganan.length === 1) frases.push(`Sin ${alma.ganan[0].nombre} no habría sido igual.`)
  if (frases.length < 3) frases.push(`${ciudadDe(viaje.destino)} no sabe la que se le vino encima.`)

  return {
    saludo: 'Queridos nosotros:',
    texto: frases.join(' '),
    despedida: elige(['Lo repetiríamos mañana mismo.', 'No cambiaríamos nada. Bueno, el hotel.', 'La próxima, con más siestas.', 'Que no pasen otros diez años.']),
  }
}

// Para las fotos sin pie. Valen para cualquiera, salga lo que salga en ella.
export const PIES = [
  'Prueba de que estuvimos',
  'Esta, para enmarcar',
  'No preguntéis',
  'Aquí aún nos quedaban pilas',
  'La buena era la siguiente',
  'Nadie recuerda quién la hizo',
  'Sin filtros, así nos fue',
  'Teníais que haber estado',
  'Mejor en persona',
  'Esto no estaba en el plan',
  'Quince intentos después',
  'De las que no se borran',
]

// Alguien del grupo pegado en la página, con cara de lo que dice
export const PEGATINAS = [
  { cambio: 'ojeras', texto: (n) => `${n}: «cinco minutos más»` },
  { cambio: 'calor', texto: (n) => `${n}: «si está aquí al lado»` },
  { cambio: 'grito', texto: (n) => `${n}, dando indicaciones` },
  { cambio: 'amor', texto: (n) => `${n}, al ver llegar la comida` },
  { cambio: 'mosqueo', texto: (n) => `${n}, antes del café` },
  { cambio: 'resaca', texto: (n) => `${n}, a la mañana siguiente` },
]

// La portada de la revista: { titular, entradilla, amarillo, redondo, faja: [3] }
export function portada({ viaje, actividades = [], fotos = [], total = 0, saldos, premios }, { version = 0, deudas = true } = {}) {
  const { elige, baraja } = azar(`${viaje.id}-revista-${version}`)
  const ciudad = ciudadDe(viaje.destino)
  const n = viaje.participantes.length
  const dias = numeroDeDia(viaje, viaje.fecha_fin)
  const moroso = deudas && quienMasDebe(viaje, saldos)
  const dados = premiosDe(viaje, premios)
  const noticias = baraja(hazanas(dados)).map(({ quien, que }) => `${quien.nombre} ${que}`)
  const [titular, entradilla] = moroso
    ? elige([
        [`${moroso.quien.nombre} no suelta la cartera`, `Debe ${dinero(moroso.centimos)} y se le oyó pedir postre`],
        [`¿Dónde están los ${dinero(moroso.centimos)} de ${moroso.quien.nombre}?`, 'El grupo espera. Sentado, por si acaso'],
      ])
    : noticias.length > 0
      ? [noticias.shift(), 'Quienes lo vieron aún no se lo explican']
      : elige([
          [`${ciudad} no volverá a ser igual`, `${alEmpezar(contar(n, 'persona', 'personas'))}, ${contar(dias, 'día', 'días')} y cero arrepentimientos`],
          [`Lo que pasó en ${ciudad}`, '…ya no se queda en el grupo: aquí está todo'],
        ])
  const relleno = baraja([
    'Nadie leyó el itinerario',
    '«Si está aquí al lado», y no estaba',
    actividades.length > 1 ? `${alEmpezar(enLetra(actividades.length))} planes y ninguno a su hora` : 'Improvisaron, y se notó',
    'El drama de elegir dónde cenar',
  ])
  return {
    titular,
    entradilla,
    amarillo: noticias[0] ?? relleno[0],
    redondo: noticias[1] ?? relleno[1],
    faja: [
      dados.length > 0 ? 'Los premios, uno a uno' : 'Quién es quién',
      fotos.length > 0 ? 'Las fotos del viaje' : 'Todos los detalles',
      total > 0 ? `${dinero(total)} en ${contar(dias, 'día', 'días')}` : 'El horóscopo viajero',
    ],
  }
}

const TITULARES = {
  monumento: (t) => [`${t}: siglos en pie, y nosotros ni una tarde`, `${t}, vista por quien ya no sentía los pies`],
  museo: (t) => [`${t}: arte, silencio y ganas de sentarse`, `${t}, en tiempo récord`],
  restaurante: (t) => [`${t}: lo que pasó en esa mesa`, `${t}: nadie pidió la cuenta`],
  tour: (t) => [`${t}: nadie escuchó la explicación`, `${t}, y se perdieron igual`],
  sitio_interes: (t) => [`${t}: cien fotos y ninguna recta`, `${t}: de verdad que era ahí`],
  otro: (t) => [`${t}: la versión oficial`, `${t}, contado por quienes estuvieron`],
}
const CITAS = [
  ['Si está aquí al lado', 'Alguien, a dos horas de allí'],
  ['Yo no tengo hambre', 'Alguien, antes de pedir tres platos'],
  ['Cinco minutos y salimos', 'Alguien, hace cuarenta'],
  ['Eso lo pago yo y ya hacemos cuentas', 'Últimas palabras'],
  ['Me lo sé de memoria', 'Alguien, con el mapa al revés'],
  ['Hoy nos acostamos pronto', 'Alguien, a las tres de la mañana'],
  ['La última y nos vamos', 'Alguien, en la segunda de siete'],
  ['Yo no ronco', 'Alguien, contra todas las pruebas'],
  ['Eso cabe en la maleta', 'Alguien, sentándose encima'],
]
const SIN_PLANES = [
  'De este día no consta ningún plan, y las versiones no coinciden. Unos hablan de pasear sin rumbo; otros, de buscar un baño durante una hora.',
  'El itinerario estaba en blanco y así se quedó. Testigos presenciales aseguran que se dijo «ya vamos viendo» en once ocasiones.',
  'Nadie apuntó nada, así que habrá que fiarse de la memoria del grupo. Es decir, no sabremos nunca lo que pasó.',
  'Preguntado por sus planes, el grupo respondió con un silencio y una ronda más. La investigación sigue abierta.',
]
const ANUNCIOS = [
  'Plantillas de gel «Un ratito más». Para quien dijo que estaba cerca.',
  'Se busca maleta vacía. La nuestra ya no cierra.',
  'Academia «Es por aquí». Aprende a leer mapas a tu ritmo.',
  'Tapones «Yo no ronco». Duerme aunque compartas habitación.',
  'Despertador «Cinco minutos más». Suena a la décima.',
  'Paraguas «Si no va a llover». Pequeño, caro y tarde.',
]

// El reportaje de un día: { titular, parrafos, cita: [texto, quién], anuncio }
// 'turno' es el número de página: así lo que se repite tarda en volver a salir.
export function reportaje({ viaje, gastos = [] }, { dia, planes, fotos }, { version = 0, turno = 0 } = {}) {
  const { elige } = azar(`${viaje.id}-${dia}-${version}`)
  const porTurno = (lista, cual) => azar(`${viaje.id}-${cual}-${version}`).baraja(lista)[turno % lista.length]
  const actividades = planes.filter(({ actividad }) => actividad).map(({ actividad }) => actividad)
  const estrella = actividades.length > 0 && elige(actividades)
  const titular = estrella
    ? elige(TITULARES[estrella.tipo](estrella.titulo))
    : planes.length > 0
      ? `${planes[0].transporte.origen} → ${planes[0].transporte.destino}, sin comentarios`
      : porTurno(['Un día sin planes. Y se notó', 'Improvisar también es un plan', '«Ya vamos viendo»: así acabó', 'Ni ellos saben qué hicieron', 'El misterio del día en blanco', 'Pasear también cansa', 'Nada que hacer, y lo hicieron'], 'titulares')

  const contados = planes.map(({ hora, actividad, transporte }, i) => {
    const ultimo = i === planes.length - 1 && i > 0
    if (transporte) {
      const { nombre } = TRANSPORTES[transporte.tipo]
      const como = transporte.tipo === 'otro' ? '' : ` en ${nombre.toLowerCase()}`
      return `${hora ? `A las ${hora}, camino` : 'Camino'} de ${transporte.destino}${como}, con todo el equipaje y ninguna prisa.`
    }
    const donde = actividad.lugar && actividad.lugar !== actividad.titulo ? ` (${actividad.lugar})` : ''
    const que = `«${actividad.titulo}»${donde}`
    if (i === 0) return hora ? `El plan decía ${hora}: ${que}. Fuentes cercanas hablan de media hora más tarde.` : `Todo empezó con ${que}.`
    if (ultimo) return `La jornada se cerró ${hora ? `a las ${hora} ` : ''}con ${que}, y nadie ha querido hacer declaraciones.`
    return hora ? `A las ${hora} tocaba ${que}.` : `Entre medias, ${que}.`
  })
  const parrafos = [contados.join(' ') || porTurno(SIN_PLANES, 'sin-planes')]
  const deHoy = gastos.filter((gasto) => gasto.fecha === dia && !gasto.es_pago)
  const suma = deHoy.reduce((total, { centimos }) => total + centimos, 0)
  if (suma > 0) {
    const mayor = deHoy.toSorted((a, b) => b.centimos - a.centimos)[0]
    parrafos.push(`La broma salió por ${dinero(suma)}, y lo que más dolió fue «${mayor.concepto}».`)
  }
  if (fotos.length > 0) parrafos.push(fotos.length === 1 ? 'Queda una foto como prueba.' : `Quedan ${enLetra(fotos.length)} fotos como prueba.`)

  const conPie = fotos.find(({ pie }) => pie)
  const cita = conPie ? [conPie.pie, `${quienEs(viaje, conPie.autora_id)?.nombre ?? 'Alguien'}, al pie de una foto`] : porTurno(CITAS, 'citas')
  return { titular, parrafos, cita, anuncio: porTurno(ANUNCIOS, 'anuncios') }
}

const HOROSCOPO = [
  'Los astros piden siesta. Hazles caso.',
  'Mercurio retrógrado: no lleves tú el mapa.',
  'Se acerca un gran amor. O un gran bocadillo.',
  'Buen momento para devolver lo que debes.',
  'Júpiter aconseja llevar menos ropa. La mitad.',
  'Una cola larga pondrá a prueba tu paciencia.',
  'Tu color de la suerte es el del chubasquero.',
  'Venus te sonríe; el camarero, no.',
  'Esta semana llegarás a tiempo. Es broma.',
  'Evita decir «es por aquí» hasta el jueves.',
  'La Luna ve otro viaje pronto. Ve ahorrando.',
  'Recibirás un grito inesperado en el móvil.',
]
export const horoscopo = (viaje, { version = 0 } = {}) => {
  const barajado = azar(`${viaje.id}-horoscopo-${version}`).baraja(HOROSCOPO)
  return viaje.participantes.map((quien, i) => ({ quien, texto: barajado[i % barajado.length] }))
}
