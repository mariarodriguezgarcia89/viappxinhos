// El diploma de un premio, dibujado en un lienzo para poder compartirlo como imagen.
import { VISTAS, dibujar } from '../avatar/piezas.js'
import { TRAZOS } from '../dibujo/trazos.js'
import { enLineas } from './premios.js'

export const ANCHO = 900
export const ALTO = 1200
const TITULOS = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const TEXTO = '"Figtree Variable", system-ui, sans-serif'
const TINTA = '#17302b'
const PAPEL = '#fffdf9'

const LOGO = { ancho: 520, alto: 132 }
let logo

// Sin esto, la primera vez saldría con la letra del sistema y sin logotipo
export const cargarLetras = () => {
  logo ??= Object.assign(new Image(), { src: '/logo.svg' })
  const letras = [`700 60px ${TITULOS}`, `500 30px ${TEXTO}`].map((letra) => document.fonts.load(letra, 'añ'))
  return Promise.all([...letras, logo.decode()]).catch(() => {})
}

export function pintarDiploma(lienzo, { premio, ganan, viaje, fechas }) {
  const c = lienzo.getContext('2d')
  lienzo.width = ANCHO
  lienzo.height = ALTO
  const centro = ANCHO / 2
  const caja = (color, x, y, ancho, alto) => {
    c.fillStyle = color
    c.fillRect(x, y, ancho, alto)
  }
  const trazo = (d, x, y, escala, color) => {
    c.save()
    c.translate(x, y)
    c.scale(escala, escala)
    c.fillStyle = color
    c.fill(new Path2D(d))
    c.restore()
  }
  // Reduce la letra hasta que quepa en las líneas que se le dan. Devuelve dónde acaba.
  const escribir = (texto, y, { letra, peso = 500, tam, lineas = 1, color = TINTA, ancho = ANCHO - 170 }) => {
    let partes
    let px = tam + 2
    do {
      px -= 2
      c.font = `${peso} ${px}px ${letra}`
      partes = enLineas(texto, ancho, (t) => c.measureText(t).width)
    } while (px > 18 && (partes.length > lineas || partes.some((t) => c.measureText(t).width > ancho)))
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    partes.forEach((parte, i) => c.fillText(parte, centro, y + px + i * px * 1.12, ancho))
    return y + partes.length * px * 1.12
  }

  // Marco de píxeles, con las esquinas mordidas
  caja(premio.color, 0, 0, ANCHO, ALTO)
  caja(PAPEL, 40, 40, ANCHO - 80, ALTO - 80)
  for (const x of [40, ANCHO - 70]) for (const y of [40, ALTO - 70]) caja(premio.color, x, y, 30, 30)
  for (const x of [80, ANCHO - 90]) for (const y of [80, ALTO - 90]) caja('#e9b44c', x, y, 10, 10)

  let y = escribir('Premio', 82, { letra: TEXTO, tam: 34, color: '#5b6a64' })
  y = escribir(premio.nombre, y + 4, { letra: TITULOS, peso: 700, tam: 84, color: premio.color })
  escribir(premio.motivo, y + 12, { letra: TEXTO, tam: 34 })

  // Quien gana, sobre un pedestal con el icono
  const { ancho, alto } = VISTAS.retrato
  const gente = ganan.slice(0, 3)
  const escala = gente.length === 1 ? 5 : gente.length === 2 ? 3 : 2
  const suelo = 860
  const paso = ancho * escala + 16
  gente.forEach((persona, i) => {
    const x = centro + (i - (gente.length - 1) / 2) * paso - (ancho * escala) / 2
    const arriba = suelo - alto * escala
    if (persona.avatar) {
      for (const [color, d] of dibujar(persona.avatar, { cambios: ['grito'] }).dibujo) trazo(d, x, arriba, escala, color)
    } else {
      caja('#d5ebe1', x, arriba, ancho * escala, alto * escala)
      c.font = `700 ${50 * escala}px ${TITULOS}`
      c.fillStyle = TINTA
      c.textAlign = 'center'
      c.fillText([...persona.nombre][0].toUpperCase(), x + (ancho * escala) / 2, arriba + 74 * escala)
    }
  })
  caja(premio.color, 130, suelo, ANCHO - 260, 92)
  caja('#e9b44c', 130, suelo, ANCHO - 260, 10)
  trazo(TRAZOS[premio.icono], centro - 30, suelo + 22, 5, '#ffffff')

  const nombres = new Intl.ListFormat('es').format(ganan.map(({ nombre }) => nombre))
  escribir(nombres, suelo + 104, { letra: TITULOS, peso: 700, tam: 64 })
  escribir(`${viaje.nombre} · ${fechas}`, suelo + 184, { letra: TEXTO, tam: 28, color: '#5b6a64' })
  if (logo?.naturalWidth) {
    const alto = 52
    const ancho = (alto * LOGO.ancho) / LOGO.alto
    c.drawImage(logo, centro - ancho / 2, suelo + 230, ancho, alto)
  }
}
