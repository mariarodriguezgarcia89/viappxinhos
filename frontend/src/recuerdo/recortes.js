// Tijeras, celo y sellos: con lo que se montan la postal, el álbum y la revista.
import '@fontsource/anton/latin-400.css'
import '@fontsource/caveat/latin-500.css'
import '@fontsource/caveat/latin-700.css'
import '@fontsource/pacifico/latin-400.css'
import '@fontsource/playfair-display/latin-900.css'
import '@fontsource/reenie-beanie/latin-400.css'
import '@fontsource/special-elite/latin-400.css'
import { VISTAS } from '../avatar/piezas.js'
import { TINTA, TITULOS, cargarLetras, enLineas, papel } from '../dibujo/papel.js'

export const MANO = 'Caveat, cursive'
export const FIRMA = '"Reenie Beanie", Caveat, cursive'
export const ROTULO = 'Pacifico, cursive'
export const GRITON = 'Anton, Impact, sans-serif'
export const REVISTA = '"Playfair Display", Georgia, serif'
export const MAQUINA = '"Special Elite", "Courier New", monospace'
export const BOLI = '#24407a'
export const ROJO = '#a3321f'

const LETRAS = [
  `500 40px ${MANO}`,
  `700 40px ${MANO}`,
  `400 40px ${FIRMA}`,
  `400 40px ${ROTULO}`,
  `400 40px ${GRITON}`,
  `900 40px ${REVISTA}`,
  `400 40px ${MAQUINA}`,
]
export const cargarRecortes = () =>
  Promise.all([cargarLetras(), ...LETRAS.map((letra) => document.fonts.load(letra, 'añ'))]).catch(() => {})

const nuevoLienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: ancho, height: alto })

// Cada personaje se pinta una vez en grande y luego se pega: girado directamente saldrían rayas entre píxeles
const figuras = new WeakMap()
function figura(quien, vista, cambio, silueta) {
  if (!figuras.has(quien)) figuras.set(quien, new Map())
  const suyas = figuras.get(quien)
  const clave = `${vista}-${cambio}-${silueta}`
  if (!suyas.has(clave)) {
    const { ancho, alto } = VISTAS[vista]
    const lienzo = document.createElement('canvas')
    const { c, persona } = papel(lienzo, ancho * 4, alto * 4)
    persona(quien, 0, 0, 4, { vista, cambios: cambio ? [cambio] : [] })
    if (silueta) {
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, lienzo.width, lienzo.height)
    }
    suyas.set(clave, lienzo)
  }
  return suyas.get(clave)
}

let grano
function conGrano(c) {
  if (!grano) {
    grano = nuevoLienzo(256, 256)
    const g = grano.getContext('2d')
    const datos = g.createImageData(256, 256)
    for (let i = 0; i < datos.data.length; i += 4) {
      datos.data.set([110, 90, 60, Math.random() * 38], i)
    }
    g.putImageData(datos, 0, 0)
  }
  return c.createPattern(grano, 'repeat')
}

export const CINTAS = ['#e9b44c', '#8dbba6', '#e58f6f', '#7fb0d8', '#b98bc4']

// 'escala': cuánto se amplía todo lo que se dibuje después
export function recortes(lienzo, ancho, alto, escala = 1) {
  const base = papel(lienzo, ancho * escala, alto * escala)
  const { c, caja } = base
  c.scale(escala, escala)
  c.imageSmoothingQuality = 'high'

  // Dibuja con el origen en ese punto y girado esos grados
  const girar = (x, y, grados, dibujar) => {
    c.save()
    c.translate(x, y)
    c.rotate((grados * Math.PI) / 180)
    dibujar()
    c.restore()
  }
  const conSombra = (cuanta, dibujar) => {
    c.save()
    c.shadowColor = 'rgb(0 0 0 / 30%)'
    c.shadowBlur = cuanta * escala
    c.shadowOffsetY = (cuanta / 2) * escala
    dibujar()
    c.restore()
  }
  const forma = (puntos) => {
    c.beginPath()
    puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
  }
  const redondeada = (x, y, w, h, radio) => {
    c.beginPath()
    if (c.roundRect) c.roundRect(x, y, w, h, radio)
    else c.rect(x, y, w, h)
  }
  const papelViejo = (x, y, w, h) => {
    c.fillStyle = conGrano(c)
    c.fillRect(x, y, w, h)
  }

  // Llena su hueco sin deformarse
  const imagen = (img, x, y, w, h) => {
    const cuanto = Math.max(w / img.width, h / img.height)
    const [sw, sh] = [w / cuanto, h / cuanto]
    c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
  }
  // (x, y) es donde pisa y 'w' lo que mide de ancho
  const pegar = (quien, x, y, w, { vista = 'retrato', cambio, giro = 0, borde = 0 } = {}) => {
    const h = (w * VISTAS[vista].alto) / VISTAS[vista].ancho
    girar(x, y, giro, () => {
      if (borde) {
        const blanca = figura(quien, vista, cambio, true)
        conSombra(8, () => c.drawImage(blanca, -w / 2, -h + borde, w, h))
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          c.drawImage(blanca, -w / 2 + Math.cos(a) * borde, -h + Math.sin(a) * borde, w, h)
        }
      }
      c.drawImage(figura(quien, vista, cambio, false), -w / 2, -h, w, h)
    })
  }

  // Párrafo que baja de línea solo; un salto de línea empieza otra. Devuelve dónde acaba.
  const ajustar = (texto, w) => texto.split('\n').flatMap((parrafo) => enLineas(parrafo, w, (t) => c.measureText(t).width))
  const parrafo = (texto, x, y, w, { letra, peso = 400, tam, interlinea = 1.2, color = TINTA, alinear = 'left', alto: maximo = Infinity }) => {
    let px = tam
    let lineas
    for (; ; px -= 1) {
      c.font = `${peso} ${px}px ${letra}`
      lineas = ajustar(texto, w)
      if (px <= 14 || (lineas.length * px * interlinea <= maximo && lineas.every((una) => c.measureText(una).width <= w))) break
    }
    c.fillStyle = color
    c.textAlign = alinear
    c.textBaseline = 'alphabetic'
    const desde = alinear === 'center' ? x + w / 2 : alinear === 'right' ? x + w : x
    lineas.forEach((una, i) => c.fillText(una, desde, y + px * 0.85 + i * px * interlinea, w))
    return y + lineas.length * px * interlinea
  }
  const medir = (texto, w, { letra, peso = 400, tam, interlinea = 1.2 }) => {
    c.font = `${peso} ${tam}px ${letra}`
    return ajustar(texto, w).length * tam * interlinea
  }

  const cinta = (x, y, w, giro, color) =>
    girar(x, y, giro, () => {
      c.globalAlpha = 0.85
      const dientes = [-w / 2, w / 2].map((borde, lado) =>
        Array.from({ length: 5 }, (_, i) => [borde + (i % 2 ? (lado ? -5 : 5) : 0), (lado ? 1 : -1) * -17 + (lado ? -1 : 1) * i * -8.5]),
      )
      forma([...dientes[0].reverse(), ...dientes[1].reverse()])
      c.fillStyle = color
      c.fill()
      c.fillStyle = 'rgb(255 255 255 / 30%)'
      for (let i = -w / 2 + 14; i < w / 2 - 14; i += 28) c.fillRect(i, -17, 14, 34)
    })

  // Foto con marco blanco y algo escrito debajo. (x, y) es la esquina; 'pintar' recibe el hueco.
  const LETRA_PIE = { letra: MANO, peso: 700, tam: 36, interlinea: 1.02 }
  const altoPolaroid = (w, h, pie) => 16 + h + 12 + Math.max(36, Math.min(110, medir(pie, w - 44, LETRA_PIE))) + 16
  const polaroid = (x, y, w, h, { pie, giro = 0, color, pintar }) => {
    const todo = altoPolaroid(w, h, pie)
    girar(x + w / 2, y + todo / 2, giro, () => {
      c.translate(-w / 2, -todo / 2)
      conSombra(20, () => caja('#fffdf7', 0, 0, w, todo))
      c.save()
      c.beginPath()
      c.rect(16, 16, w - 32, h)
      c.clip()
      pintar(16, 16, w - 32, h)
      c.restore()
      parrafo(pie, 22, 16 + h + 12, w - 44, { ...LETRA_PIE, alto: 110, color: '#2b3a55', alinear: 'center' })
      if (color) cinta(w / 2, 0, Math.min(170, w * 0.36), giro * -1.4, color)
    })
    return todo
  }

  const matasellos = (x, y, radio, { alrededor, arriba, abajo, giro = 0, color = TINTA }) =>
    girar(x, y, giro, () => {
      c.globalAlpha = 0.8
      c.strokeStyle = color
      c.lineWidth = radio * 0.04
      for (const r of [radio, radio * 0.65]) {
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.stroke()
      }
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'alphabetic'
      // Letra a letra, repartidas por toda la vuelta
      const una = `${alrededor.toUpperCase().slice(0, 34)} · `
      const letras = [...una.repeat(Math.max(1, Math.round(26 / una.length)))]
      c.font = `800 ${Math.min(radio * 0.2, (radio * 4.4) / letras.length)}px ${TITULOS}`
      letras.forEach((letra, i) => {
        c.save()
        c.rotate((i / letras.length) * Math.PI * 2 - Math.PI / 2)
        c.fillText(letra, 0, -radio * 0.76)
        c.restore()
      })
      c.font = `800 ${radio * 0.27}px ${TITULOS}`
      c.fillText(arriba, 0, -radio * 0.02, radio * 1.2)
      c.font = `800 ${radio * 0.22}px ${TITULOS}`
      c.fillText(abajo, 0, radio * 0.25, radio * 1.2)
    })

  // Papel con los bordes de abajo (y los de arriba, si se quiere) rasgados a mano o en picos
  const rasgado = (w, h, { picos = false, arriba = false, color = '#fffdf7' } = {}) => {
    const cuantos = picos ? Math.round(w / 16) * 2 : 9
    const borde = (y, sentido) =>
      Array.from({ length: cuantos + 1 }, (_, i) => [(w * i) / cuantos, y + sentido * (picos ? (i % 2 ? 9 : 0) : ((i * 7) % 5) * 1.6)])
    conSombra(14, () => {
      forma([...(arriba ? borde(0, 1) : [[0, 0], [w, 0]]), ...borde(h, -1).reverse()])
      c.fillStyle = color
      c.fill()
    })
  }
  const discontinua = (x1, y1, x2, y2, color = 'rgb(23 48 43 / 40%)', ancho = 2) => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = ancho
    c.setLineDash([8, 6])
    c.beginPath()
    c.moveTo(x1, y1)
    c.lineTo(x2, y2)
    c.stroke()
    c.restore()
  }

  // El corazón de la marca, con sus dos chinchetas
  const corazon = (x, y, w, [izquierda, derecha] = ['#1f6b57', '#e9b44c']) => {
    c.save()
    c.translate(x, y)
    c.scale(w / 100, w / 100)
    for (const [color, d] of [
      [izquierda, 'M49 80 7 42A25 25 0 1 1 49 25ZM25 16a9 9 0 1 0 .1 0Z'],
      [derecha, 'M51 80 93 42A25 25 0 1 0 51 25ZM75 16a9 9 0 1 0 .1 0Z'],
    ]) {
      c.fillStyle = color
      c.fill(new Path2D(d), 'evenodd')
    }
    c.restore()
  }

  // 'papel' centra según el lienzo, que aquí va ampliado
  const escribir = (texto, y, opciones) => base.escribir(texto, y, { x: ancho / 2, ancho: ancho - 170, ...opciones })

  return {
    ...base,
    escribir,
    girar,
    conSombra,
    forma,
    redondeada,
    papelViejo,
    imagen,
    pegar,
    parrafo,
    medir,
    cinta,
    polaroid,
    altoPolaroid,
    matasellos,
    rasgado,
    discontinua,
    corazon,
  }
}
