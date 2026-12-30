// La postal del viaje: el grupo entero delante del paisaje, con su sello.
import { VISTAS } from '../avatar/piezas.js'
import { PAPEL, SUAVE, TINTA, TITULOS, papel } from '../dibujo/papel.js'
import { partesDelDia, rango } from '../viajes/fechas.js'

export const ANCHO = 1080
export const ALTO = 1350

export const FRASES = [
  'Saludos desde',
  'Sobrevivimos a',
  'Nos echaron de',
  'Sin un duro en',
  'Nadie nos aguanta en',
  'Se nos fue de las manos en',
]

const BORDE = 40
const SUELO = 1130 // donde acaba el dibujo y empieza la tira de abajo
const CIELO = '#b3d8c5'
const PUNTO = 9 // lo que mide cada píxel del paisaje
const POR_FILA = 7

export const ciudadDe = (destino) => destino.split(',')[0].trim() || destino

// 'svg' es el Paisaje ya pintado en la página
async function comoImagen(svg) {
  const copia = svg.cloneNode(true)
  copia.setAttribute('width', 160 * PUNTO)
  copia.setAttribute('height', 80 * PUNTO)
  const imagen = new Image()
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`
  await imagen.decode()
  return imagen
}
const cargarSello = async () => {
  const imagen = Object.assign(new Image(), { src: '/corazon-192.png' })
  await imagen.decode()
  return imagen
}

// Lo que tarda se carga antes, para que al cambiar de frase no parpadee
export const cargarDibujos = async (svg) => {
  const [paisaje, sello] = await Promise.all([comoImagen(svg), cargarSello().catch(() => null)])
  return { paisaje, sello }
}

export function pintarPostal(lienzo, { viaje, frase, paisaje, sello }) {
  const { c, caja, escribir, persona, ponerLogo } = papel(lienzo, ANCHO, ALTO)
  const dentro = ANCHO - BORDE * 2
  caja(PAPEL, 0, 0, ANCHO, ALTO)

  c.save()
  c.beginPath()
  c.rect(BORDE, BORDE, dentro, SUELO - BORDE)
  c.clip()
  caja(CIELO, BORDE, BORDE, dentro, SUELO)
  c.imageSmoothingEnabled = false
  c.drawImage(paisaje, (ANCHO - 160 * PUNTO) / 2, SUELO - 80 * PUNTO)

  // Quien va detrás se dibuja antes y un poco más arriba
  const gente = viaje.participantes
  const filas = Math.ceil(gente.length / POR_FILA)
  const { ancho, alto } = VISTAS.cuerpo
  for (let fila = filas - 1; fila >= 0; fila--) {
    const deEsta = gente.slice(fila * POR_FILA, (fila + 1) * POR_FILA)
    const paso = Math.min(200, (dentro - 90) / deEsta.length)
    deEsta.forEach((quien, i) => {
      const centro = ANCHO / 2 + (i - (deEsta.length - 1) / 2) * paso + (fila % 2) * (paso / 2)
      persona(quien, centro - ancho, SUELO - 14 - fila * 120 - alto * 2, 2, { vista: 'cuerpo' })
    })
  }
  c.restore()

  const y = escribir(frase, 84, { letra: TITULOS, peso: 700, tam: 62, ancho: dentro - 100 })
  escribir(ciudadDe(viaje.destino), y, { letra: TITULOS, peso: 700, tam: 190, lineas: filas > 1 ? 1 : 2, ancho: dentro - 100 })

  // La tira de abajo: de qué viaje es, y el sello con su matasellos
  const texto = { x: BORDE + 16, alinear: 'left', ancho: 680 }
  escribir(viaje.nombre, SUELO + 14, { ...texto, letra: TITULOS, peso: 700, tam: 46 })
  escribir(rango(viaje.fecha_inicio, viaje.fecha_fin), SUELO + 74, { ...texto, tam: 28, color: SUAVE })
  ponerLogo(BORDE + 16, SUELO + 126, 46)
  const [selloX, selloY, lado] = [ANCHO - BORDE - 156, SUELO + 22, 148]
  caja('#d5ebe1', selloX, selloY, lado, lado)
  // Los dientes del sello
  for (let i = 0; i <= lado; i += 18.5) {
    for (const [x, yy] of [[selloX + i, selloY], [selloX + i, selloY + lado], [selloX, selloY + i], [selloX + lado, selloY + i]]) {
      c.beginPath()
      c.arc(x, yy, 5, 0, Math.PI * 2)
      c.fillStyle = PAPEL
      c.fill()
    }
  }
  if (sello) c.drawImage(sello, selloX + 18, selloY + 18, lado - 36, lado - 36)
  c.save()
  c.globalAlpha = 0.75
  c.strokeStyle = TINTA
  c.lineWidth = 4
  for (const radio of [58, 46]) {
    c.beginPath()
    c.arc(selloX - 28, selloY + 78, radio, 0, Math.PI * 2)
    c.stroke()
  }
  const { day, month } = partesDelDia(viaje.fecha_inicio)
  const fecha = { x: selloX - 28, letra: TITULOS, peso: 700, ancho: 80 }
  escribir(`${day} ${month}`, selloY + 44, { ...fecha, tam: 24 })
  escribir(viaje.fecha_inicio.slice(0, 4), selloY + 74, { ...fecha, tam: 24 })
  c.restore()
}
