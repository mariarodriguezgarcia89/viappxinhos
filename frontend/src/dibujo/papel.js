// Para dibujar imágenes que salen de la app: diplomas, postales, el álbum y la revista.
import { VISTAS, dibujar } from '../avatar/piezas.js'

export const TITULOS = '"Bricolage Grotesque Variable", system-ui, sans-serif'
export const TEXTO = '"Figtree Variable", system-ui, sans-serif'
export const TINTA = '#17302b'
export const SUAVE = '#5b6a64'
export const PAPEL = '#fffdf9'
export const AMARILLO = '#e9b44c'

const LOGO = { ancho: 520, alto: 132 }
let logo

// Sin esto, la primera vez saldría con la letra del sistema y sin logotipo
export const cargarLetras = () => {
  logo ??= Object.assign(new Image(), { src: '/logo.svg' })
  const letras = [`700 60px ${TITULOS}`, `500 30px ${TEXTO}`].map((letra) => document.fonts.load(letra, 'añ'))
  return Promise.all([...letras, logo.decode()]).catch(() => {})
}

// Parte un texto en líneas que quepan, sin separar lo que va unido con espacio duro («34 €»). 'mide' devuelve el ancho de un texto.
export function enLineas(texto, ancho, mide) {
  const lineas = []
  for (const palabra of texto.split(/[ \n\t]+/).filter(Boolean)) {
    const junta = lineas.length ? `${lineas.at(-1)} ${palabra}` : palabra
    if (lineas.length && mide(junta) <= ancho) lineas[lineas.length - 1] = junta
    else lineas.push(palabra)
  }
  return lineas
}

// Deja el lienzo en blanco con ese tamaño y devuelve con qué dibujar en él.
export function papel(lienzo, ancho, alto) {
  const c = lienzo.getContext('2d')
  lienzo.width = ancho
  lienzo.height = alto
  const caja = (color, x, y, w, h) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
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
  // 'x' es el centro o, con alinear: 'left', el borde.
  const escribir = (texto, y, opciones) => {
    const { letra = TEXTO, peso = 500, tam, lineas = 1, color = TINTA, x = ancho / 2, alinear = 'center' } = opciones
    const cabe = opciones.ancho ?? ancho - 170
    let partes
    let px = tam + 2
    do {
      px -= 2
      c.font = `${peso} ${px}px ${letra}`
      partes = enLineas(texto, cabe, (t) => c.measureText(t).width)
    } while (px > 18 && (partes.length > lineas || partes.some((t) => c.measureText(t).width > cabe)))
    c.fillStyle = color
    c.textAlign = alinear
    c.textBaseline = 'alphabetic'
    partes.forEach((parte, i) => c.fillText(parte, x, y + px + i * px * 1.12, cabe))
    return y + partes.length * px * 1.12
  }
  // El personaje de alguien o, si no tiene, su inicial
  const persona = ({ avatar, nombre }, x, y, escala, { vista = 'retrato', cambios } = {}) => {
    const marco = VISTAS[vista]
    if (avatar) {
      for (const [color, d] of dibujar(avatar, { vista, cambios }).dibujo) trazo(d, x, y, escala, color)
      return
    }
    const lado = Math.min(marco.ancho, marco.alto) * escala
    const arriba = y + marco.alto * escala - lado
    caja('#d5ebe1', x, arriba, lado, lado)
    c.font = `700 ${lado * 0.55}px ${TITULOS}`
    c.fillStyle = TINTA
    c.textAlign = 'center'
    c.fillText([...nombre][0].toUpperCase(), x + lado / 2, arriba + lado * 0.7)
  }
  const ponerLogo = (x, y, altura) => {
    if (logo?.naturalWidth) c.drawImage(logo, x, y, (altura * LOGO.ancho) / LOGO.alto, altura)
  }
  return { c, caja, trazo, escribir, persona, ponerLogo }
}
