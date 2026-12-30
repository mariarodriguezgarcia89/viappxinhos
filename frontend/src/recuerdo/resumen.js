// El viaje entero en un PDF: portada, quién iba, los premios y cada día con sus planes y sus fotos.
// Lo lee cualquiera a quien se le pase: ni reservas, ni documentos, ni quién debe a quién.
import { tituloDelDia } from '../album/dia.js'
import { PAPEL, SUAVE, TINTA, TITULOS, papel } from '../dibujo/papel.js'
import { TRAZOS } from '../dibujo/trazos.js'
import { PREMIOS } from '../premios/premios.js'
import { enEuros } from '../viajes/dinero.js'
import { diaCorto, diasDelViaje, numeroDeDia, planesDelDia } from '../viajes/fechas.js'
import { quienEs } from '../viajes/personas.js'
import { ICONO_TIPO, TIPOS } from '../viajes/tipos.js'
import { TRANSPORTES } from '../viajes/transportes.js'
import { hacerPdf } from './pdf.js'

const [ANCHO, ALTO] = [1240, 1754] // un A4 a 150 puntos por pulgada
const LADO = 90
const UTIL = ANCHO - LADO * 2
const FIN = ALTO - 130 // debajo va el pie
const ARENA = '#f4eee4'
const HUECO = 20
export const FOTOS_POR_DIA = 6

const izquierda = { alinear: 'left', x: LADO, ancho: UTIL }

const aJpeg = (lienzo) =>
  new Promise((listo, falla) => {
    lienzo.toBlob(
      (blob) => (blob ? blob.arrayBuffer().then((datos) => listo(new Uint8Array(datos)), falla) : falla(new Error('vacío'))),
      'image/jpeg',
      0.85,
    )
  })

// Cómo se reparten las fotos de un día: una, a lo ancho; dos o cuatro, de dos en dos; y si no, de tres en tres.
export function repartir(cuantas) {
  const columnas = cuantas === 1 ? 1 : cuantas === 2 || cuantas === 4 ? 2 : 3
  const ancho = (UTIL - HUECO * (columnas - 1)) / columnas
  return { columnas, ancho, alto: columnas === 1 ? 520 : columnas === 2 ? 400 : ancho }
}

// 'traer' da el Blob de una foto y 'alPasar' recibe cuánto lleva, de 0 a 1.
// Devuelve el PDF y cuántas fotos no se han podido poner.
export async function hacerResumen({ viaje, postal, actividades, transportes, fotos, total, premios, traer, alPasar }) {
  const lienzo = document.createElement('canvas')
  const paginas = []
  let hoja
  let y

  const empezar = () => {
    hoja = papel(lienzo, ANCHO, ALTO)
    hoja.caja(ARENA, 0, 0, ANCHO, ALTO)
    y = LADO
  }
  const acabar = async () => {
    hoja.ponerLogo(LADO, ALTO - 96, 42)
    hoja.escribir(String(paginas.length + 1), ALTO - 90, { x: ANCHO - LADO, alinear: 'right', tam: 26, color: SUAVE })
    paginas.push({ jpeg: await aJpeg(lienzo), ancho: ANCHO, alto: ALTO })
  }
  const sitioPara = async (alto) => {
    if (y + alto <= FIN) return
    await acabar()
    empezar()
  }
  const tarjeta = (x, arriba, ancho, alto, color = PAPEL) => {
    hoja.c.fillStyle = color
    hoja.c.beginPath()
    if (hoja.c.roundRect) hoja.c.roundRect(x, arriba, ancho, alto, 22)
    else hoja.c.rect(x, arriba, ancho, alto)
    hoja.c.fill()
  }
  const icono = (nombre, x, arriba, color) => {
    tarjeta(x, arriba, 68, 68, color)
    hoja.trazo(TRAZOS[nombre], x + 10, arriba + 10, 4, '#ffffff')
  }
  const titulo = (texto) => {
    y = hoja.escribir(texto, y, { ...izquierda, letra: TITULOS, peso: 700, tam: 60 }) + 24
  }

  // Portada: la postal y el viaje en números
  empezar()
  const anchoPostal = 1000
  const altoPostal = (anchoPostal * postal.height) / postal.width
  hoja.c.drawImage(postal, (ANCHO - anchoPostal) / 2, y, anchoPostal, altoPostal)
  y += altoPostal + 40
  const dias = numeroDeDia(viaje, viaje.fecha_fin)
  const planes = actividades.length
  const cifras = [
    [dias, dias === 1 ? 'día' : 'días'],
    planes > 0 && [planes, planes === 1 ? 'plan' : 'planes'],
    fotos.length > 0 && [fotos.length, fotos.length === 1 ? 'foto' : 'fotos'],
    total > 0 && [enEuros(total), 'entre todo el grupo'],
  ].filter(Boolean)
  const anchoCifra = (UTIL - HUECO * (cifras.length - 1)) / cifras.length
  cifras.forEach(([cuanto, que], i) => {
    const x = LADO + i * (anchoCifra + HUECO)
    tarjeta(x, y, anchoCifra, 170)
    const centrado = { x: x + anchoCifra / 2, ancho: anchoCifra - 30 }
    hoja.escribir(String(cuanto), y + 28, { ...centrado, letra: TITULOS, peso: 700, tam: 58 })
    hoja.escribir(que, y + 106, { ...centrado, tam: 28, color: SUAVE })
  })
  await acabar()

  // Quién iba
  empezar()
  titulo('Quién iba')
  const [porFila, altoPersona] = [5, 300]
  const anchoPersona = (UTIL - HUECO * (porFila - 1)) / porFila
  for (let i = 0; i < viaje.participantes.length; i += porFila) {
    await sitioPara(altoPersona)
    viaje.participantes.slice(i, i + porFila).forEach((quien, n) => {
      const x = LADO + n * (anchoPersona + HUECO)
      tarjeta(x, y, anchoPersona, altoPersona - HUECO)
      hoja.persona(quien, x + (anchoPersona - 180) / 2, y, 2)
      hoja.escribir(quien.nombre, y + 230, { x: x + anchoPersona / 2, ancho: anchoPersona - 24, letra: TITULOS, peso: 700, tam: 30 })
    })
    y += altoPersona
  }
  const dados = premios?.abiertos ? PREMIOS.filter(({ id }) => premios.resultados?.[id]) : []
  if (dados.length > 0) {
    await sitioPara(230)
    y += 30
    titulo('Los premios')
    for (const premio of dados) {
      await sitioPara(110)
      icono(premio.icono, LADO, y, premio.color)
      const ganan = premios.resultados[premio.id].ganan.map((id) => quienEs(viaje, id)?.nombre).filter(Boolean)
      const alLado = { ...izquierda, x: LADO + 92, ancho: UTIL - 92 }
      hoja.escribir(`${premio.nombre}: ${new Intl.ListFormat('es').format(ganan)}`, y - 4, { ...alLado, peso: 700, tam: 34 })
      hoja.escribir(premio.motivo, y + 38, { ...alLado, tam: 26, color: SUAVE })
      y += 96
    }
  }

  // Cada día, si tiene algo que contar
  const conAlgo = diasDelViaje(viaje, [
    ...actividades.map(({ fecha }) => fecha),
    ...transportes.map(({ fecha_salida }) => fecha_salida),
    ...fotos.map(({ dia }) => dia),
  ])
  let faltan = 0
  let hechos = 0
  for (const dia of conAlgo) {
    alPasar?.(hechos++ / conAlgo.length)
    const planesDeHoy = planesDelDia(dia, actividades, transportes)
    const deHoy = fotos.filter((foto) => foto.dia === dia)
    if (planesDeHoy.length + deHoy.length === 0) continue
    const traidas = await Promise.all(
      deHoy.slice(0, FOTOS_POR_DIA).map((foto) => traer(foto).then(createImageBitmap).catch(() => null)),
    )
    const buenas = traidas.filter(Boolean)
    faltan += traidas.length - buenas.length

    // El título nunca se queda solo al final de una hoja
    y += 40
    await sitioPara(110 + (planesDeHoy.length > 0 ? 100 : repartir(buenas.length).alto))
    hoja.escribir(diaCorto(dia), y + 22, { ...izquierda, x: ANCHO - LADO, alinear: 'right', ancho: 400, tam: 32, color: SUAVE })
    titulo(tituloDelDia(viaje, dia))
    for (const { hora, actividad, transporte } of planesDeHoy) {
      await sitioPara(100)
      const [dibujo, color, nombre, detalle] = transporte
        ? [TRANSPORTES[transporte.tipo].icono, '#2f6aa3', `${transporte.origen} → ${transporte.destino}`, TRANSPORTES[transporte.tipo].nombre]
        : [ICONO_TIPO[actividad.tipo], '#1f6b57', actividad.titulo, actividad.lugar || TIPOS[actividad.tipo]]
      icono(dibujo, LADO, y, color)
      const alLado = { ...izquierda, x: LADO + 92, ancho: UTIL - 92 }
      hoja.escribir(nombre, y - 4, { ...alLado, peso: 700, tam: 34, color: TINTA })
      hoja.escribir([hora, detalle].filter(Boolean).join(' · '), y + 38, { ...alLado, tam: 26, color: SUAVE })
      y += 88
    }
    if (buenas.length > 0) {
      const { columnas, ancho, alto } = repartir(buenas.length)
      y += 12
      for (let i = 0; i < buenas.length; i += columnas) {
        await sitioPara(alto)
        buenas.slice(i, i + columnas).forEach((foto, n) => {
          const x = LADO + n * (ancho + HUECO)
          // Llena su hueco sin deformarse, como en el álbum
          const escala = Math.max(ancho / foto.width, alto / foto.height)
          const [w, h] = [ancho / escala, alto / escala]
          hoja.c.drawImage(foto, (foto.width - w) / 2, (foto.height - h) / 2, w, h, x, y, ancho, alto)
          foto.close()
        })
        y += alto + HUECO
      }
      const mas = deHoy.length - traidas.length
      if (mas > 0) {
        await sitioPara(40)
        const cuantas = mas === 1 ? 'Y otra foto más en el álbum.' : `Y otras ${mas} fotos más en el álbum.`
        y = hoja.escribir(cuantas, y - 6, { ...izquierda, tam: 26, color: SUAVE })
      }
    }
  }
  await acabar()
  lienzo.width = 0 // suelta la memoria, que en el móvil va justa
  return { pdf: hacerPdf(paginas, viaje.nombre), faltan }
}
