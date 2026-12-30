// La revista de cotilleos en PDF: portada con titulares, un reportaje por día, los premios y el horóscopo.
import { tituloDelDia } from '../album/dia.js'
import { TEXTO, TINTA, TITULOS } from '../dibujo/papel.js'
import { TRAZOS } from '../dibujo/trazos.js'
import { diaCorto, rango } from '../viajes/fechas.js'
import { azar, ciudadDe, dinero, horoscopo, portada, premiosDe, quienMasDebe, reportaje } from './frases.js'
import { ALTO, ANCHO, cuaderno } from './hojas.js'
import { GRITON, REVISTA } from './recortes.js'

const [ROSA, AMARILLO, NOCHE] = ['#c2185b', '#ffe14d', '#1a0f26']
const FOTOS_POR_DIA = 10
const M = 48
const izquierda = { x: M, alinear: 'left', ancho: ANCHO - M * 2 }
const juntar = new Intl.ListFormat('es')
const enTrozos = (lista, n) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, (i + 1) * n))

function pagina(r, numero) {
  r.caja('#fffdf9', 0, 0, ANCHO, ALTO)
  r.caja(TINTA, 0, ALTO - 58, ANCHO, 58)
  r.escribir('¡VIAXE!', ALTO - 46, { ...izquierda, letra: TEXTO, peso: 800, tam: 22, color: '#ffffff' })
  r.escribir(String(numero), ALTO - 46, { x: ANCHO - M, alinear: 'right', ancho: 100, letra: TEXTO, peso: 800, tam: 22, color: '#ffffff' })
}
const etiqueta = (r, texto, y) => {
  r.c.font = `800 24px ${TEXTO}`
  const w = Math.min(ANCHO - M * 2, r.c.measureText(texto).width + 36)
  r.caja(ROSA, M, y, w, 48)
  r.escribir(texto, y + 9, { ...izquierda, x: M + 18, ancho: w - 36, letra: TEXTO, peso: 800, tam: 24, color: '#ffffff' })
}

function hacerPortada(r, { viaje, foto, noticias }) {
  const { c, caja, escribir, girar, parrafo } = r
  r.imagen(foto, 0, 236, ANCHO, 1078)
  // El grupo, apiñado: quien va delante, en el centro
  const gente = viaje.participantes.slice(0, 7)
  const paso = Math.min(200, 860 / gente.length)
  const ancho = Math.min(430, 300 + 1000 / (gente.length + 5))
  gente
    .map((quien, i) => ({ quien, i, lejos: Math.abs(i - (gente.length - 1) / 2) }))
    .sort((a, b) => b.lejos - a.lejos)
    .forEach(({ quien, i, lejos }) => {
      const x = ANCHO / 2 + (i - (gente.length - 1) / 2) * paso
      r.conSombra(26, () => r.pegar(quien, x, 1010 - lejos * 34, ancho, { giro: (i - (gente.length - 1) / 2) * 2, cambio: [undefined, undefined, 'grito', 'ojeras'][i % 4] }))
    })
  const sombra = c.createLinearGradient(0, 780, 0, 1010)
  sombra.addColorStop(0, 'rgb(26 15 38 / 0%)')
  sombra.addColorStop(1, NOCHE)
  c.fillStyle = sombra
  c.fillRect(0, 780, ANCHO, 540)

  caja(ROSA, 0, 0, ANCHO, 236)
  c.save()
  c.scale(1.2, 1)
  escribir('¡VIAXE!', -14, { letra: GRITON, peso: 400, tam: 214, color: '#ffffff', x: 30, alinear: 'left', ancho: 620 })
  c.restore()
  ;['Nº 1', ciudadDe(viaje.destino), rango(viaje.fecha_inicio, viaje.fecha_fin), '0,00 €'].forEach((linea, i) =>
    escribir(linea, 28 + i * 30, { letra: TEXTO, peso: 800, tam: 21, color: '#ffffff', x: ANCHO - 34, alinear: 'right', ancho: 235 }),
  )
  girar(170, 372, -4, () => {
    caja(AMARILLO, -140, -96, 290, 192)
    parrafo(noticias.amarillo.toUpperCase(), -122, -78, 256, { letra: GRITON, tam: 42, interlinea: 1.12, color: NOCHE, alto: 160 })
  })
  girar(850, 386, 9, () => {
    c.fillStyle = ROSA
    c.beginPath()
    c.arc(0, 0, 118, 0, Math.PI * 2)
    c.fill()
    escribir('EXCLUSIVA', -86, { letra: GRITON, peso: 400, tam: 38, color: '#ffffff', x: 0, ancho: 170 })
    parrafo(noticias.redondo, -88, -36, 176, { letra: GRITON, tam: 29, interlinea: 1.15, color: '#ffffff', alinear: 'center', alto: 118 })
  })
  c.save()
  c.shadowColor = 'rgb(0 0 0 / 50%)'
  c.shadowOffsetY = 6
  const abajo = parrafo(noticias.titular.toUpperCase(), 40, 940, ANCHO - 80, { letra: GRITON, tam: 118, interlinea: 1.1, color: AMARILLO, alto: 280 })
  c.restore()
  escribir(noticias.entradilla, abajo + 6, { ...izquierda, x: 44, letra: TEXTO, peso: 800, tam: 34, color: '#ffffff' })
  caja(AMARILLO, 0, ALTO - 100, ANCHO, 100)
  noticias.faja.forEach((texto, i) => escribir(texto.toUpperCase(), ALTO - 66, { letra: TEXTO, peso: 800, tam: 25, color: NOCHE, x: 170 + i * 330, ancho: 296 }))
}

// Dos columnas de texto con una capitular. Devuelve dónde acaba la más larga.
function columnas(r, parrafos, y, ancho, alto) {
  const hueco = 30
  const w = (ancho - hueco) / 2
  const [primera, ...resto] = [...parrafos.join('\n')]
  let tam = 25
  let lineas
  let porColumna
  const partir = () => {
    r.c.font = `400 ${tam}px ${TEXTO}`
    const salida = []
    for (const [n, texto] of resto.join('').split('\n').entries()) {
      if (n > 0) salida.push('')
      let linea = ''
      for (const palabra of texto.split(/[ \n\t]+/).filter(Boolean)) {
        const cabe = w - (salida.length < 3 ? 78 : 0)
        const junta = linea ? `${linea} ${palabra}` : palabra
        if (linea && r.c.measureText(junta).width > cabe) {
          salida.push(linea)
          linea = palabra
        } else linea = junta
      }
      salida.push(linea)
    }
    return salida
  }
  for (; tam >= 16; tam -= 1) {
    lineas = partir()
    porColumna = Math.max(4, Math.ceil(lineas.length / 2))
    if (porColumna * tam * 1.42 <= alto) break
  }
  const paso = tam * 1.42
  r.escribir(primera, y - tam * 0.72, { letra: REVISTA, peso: 900, tam: Math.round(paso * 3.1), color: ROSA, x: M, alinear: 'left', ancho: 72 })
  r.c.font = `400 ${tam}px ${TEXTO}`
  r.c.fillStyle = TINTA
  r.c.textAlign = 'left'
  lineas.forEach((linea, i) => {
    const segunda = i >= porColumna
    const x = segunda ? M + w + hueco : M + (i < 3 ? 78 : 0)
    r.c.fillText(linea, x, y + tam + (segunda ? i - porColumna : i) * paso, w)
  })
  return y + porColumna * paso + 10
}

// Fotos en rejilla que llenan su caja
function rejilla(r, imagenes, x, y, w, h) {
  const porFila = imagenes.length <= 3 ? imagenes.length : Math.ceil(imagenes.length / 2)
  const filas = Math.ceil(imagenes.length / porFila)
  const alto = (h - 12 * (filas - 1)) / filas
  imagenes.forEach((imagen, i) => {
    const enSuFila = Math.min(porFila, imagenes.length - Math.floor(i / porFila) * porFila)
    const ancho = (w - 12 * (enSuFila - 1)) / enSuFila
    r.imagen(imagen, x + (i % porFila) * (ancho + 12), y + Math.floor(i / porFila) * (alto + 12), ancho, alto)
  })
}

// 'foto' es la de la portada y 'paisaje', el dibujo del viaje, para los días sin fotos
export async function hacerRevista(datos, { foto, paisaje, version = 0, deudas = true }) {
  const { viaje, saldos, premios } = datos
  const { dias, hoja, abrir, soltar, vaPor, acabar } = cuaderno(datos)
  const gente = viaje.participantes
  const azares = azar(`${viaje.id}-paginas-${version}`)
  await hoja((r) => hacerPortada(r, { viaje, foto, noticias: portada(datos, { version, deudas }) }))

  for (const [i, { dia, planes, fotos }] of dias.entries()) {
    vaPor(i)
    const abiertas = await abrir(fotos.slice(0, FOTOS_POR_DIA))
    const { titular, parrafos, cita, anuncio } = reportaje(datos, { dia, planes, fotos }, { version, turno: i })
    // La más apaisada, arriba
    const [grande, ...otras] = abiertas.toSorted((a, b) => b.imagen.width / b.imagen.height - a.imagen.width / a.imagen.height)
    const protagonista = gente[i % gente.length]
    await hoja((r, numero) => {
      pagina(r, numero)
      r.imagen(grande?.imagen ?? paisaje, 0, 0, ANCHO, 560)
      if (!grande) {
        const deEsta = gente.slice(0, 6)
        deEsta.forEach((quien, n) => r.pegar(quien, ANCHO / 2 + (n - (deEsta.length - 1) / 2) * Math.min(210, 900 / deEsta.length), 562, 270, { cambio: ['calor', 'quemado', undefined, 'grito'][(n + i) % 4] }))
      }
      etiqueta(r, `${tituloDelDia(viaje, dia).toUpperCase()} · ${diaCorto(dia).toUpperCase()}`, 484)
      const y = r.parrafo(titular, M, 584, ANCHO - M * 2, { letra: REVISTA, peso: 900, tam: 76, interlinea: 1.06, alto: 170 }) + 26
      const finTexto = columnas(r, parrafos, y, 560, otras.length > 0 ? 330 : 520)

      // La cita, a la derecha, y debajo alguien que la sufre
      const letraCita = { letra: REVISTA, peso: 900, tam: 36, interlinea: 1.14 }
      const altoCita = Math.min(300, r.medir(`«${cita[0]}»`, 258, letraCita)) + 96
      r.caja(AMARILLO, 646, y + 4, 306, altoCita)
      const finCita = r.parrafo(`«${cita[0]}»`, 670, y + 26, 258, { ...letraCita, alto: 300 })
      r.parrafo(cita[1], 670, finCita + 10, 258, { letra: TEXTO, peso: 800, tam: 19, color: ROSA, alto: 48 })
      const suelo = ALTO - 58
      const sitio = suelo - (y + altoCita) - 30
      const w = Math.min(270, (sitio * 90) / 112)
      if (w > 110) r.pegar(protagonista, 799, suelo, w, { cambio: azares.elige(['mosqueo', 'ojeras', 'grito', 'amor', 'resaca']) })

      const arriba = finTexto + 24
      if (otras.length > 0) rejilla(r, otras.slice(0, 3).map(({ imagen }) => imagen), M, arriba, 560, Math.min(420, suelo - 36 - arriba))
      else if (suelo - arriba > 190) {
        // Sin fotos que poner, un anuncio
        const alto = Math.min(260, suelo - 36 - arriba)
        r.caja('#e4efe9', M, arriba, 560, alto)
        r.escribir('PUBLICIDAD', arriba + 14, { letra: TEXTO, peso: 800, tam: 15, color: '#5b6a64', x: M + 280, ancho: 300 })
        const letra = { letra: TITULOS, peso: 700, tam: alto > 220 ? 42 : 34, interlinea: 1.15 }
        const aire = Math.max(0, alto - 60 - r.medir(anuncio, 480, letra)) / 2
        r.parrafo(anuncio, M + 40, arriba + 44 + aire, 480, { ...letra, alinear: 'center', alto: alto - 60 })
      }
    })
    if (otras.length > 3) {
      await hoja((r, numero) => {
        pagina(r, numero)
        r.escribir('Lo que no se vio', 40, { ...izquierda, letra: REVISTA, peso: 900, tam: 80 })
        r.escribir(`${tituloDelDia(viaje, dia)}: las imágenes que circulan por el grupo`, 142, { ...izquierda, letra: TEXTO, tam: 28 })
        const restantes = enTrozos(otras.slice(3).map(({ imagen }) => imagen), 2)
        const alto = (ALTO - 58 - 36 - 206 - 12 * (restantes.length - 1)) / restantes.length
        restantes.forEach((par, n) => rejilla(r, par, M, 206 + n * (alto + 12), ANCHO - M * 2, alto))
      })
    }
    soltar(abiertas)
  }

  const dados = premiosDe(viaje, premios)
  if (dados.length > 0) {
    await hoja((r, numero) => {
      pagina(r, numero)
      r.caja(ROSA, 0, 0, ANCHO, 190)
      r.escribir('¡Y LOS PREMIOS SON PARA…!', 44, { letra: GRITON, peso: 400, tam: 92, color: '#ffffff', ancho: ANCHO - M * 2 })
      dados.forEach(({ nombre, motivo, icono, color, ganan }, i) => {
        const [w, h] = [440, 264]
        const x = M + (i % 2) * (w + 24)
        const y = 222 + Math.floor(i / 2) * (h + 18)
        r.caja('#f4eee4', x, y, w, h)
        r.caja(color, x, y, 150, h)
        // Si hay empate, salen hasta dos
        const salen = ganan.slice(0, 2)
        r.c.save()
        r.c.beginPath()
        r.c.rect(x, y, 150, h)
        r.c.clip()
        salen.forEach((quien, n) => r.pegar(quien, x + 75 + (salen.length > 1 ? n * 60 - 30 : 0), y + h + 4, salen.length > 1 ? 120 : 164))
        r.c.restore()
        r.trazo(TRAZOS[icono], x + 14, y + 14, 4, '#ffffff')
        const alLado = { x: x + 170, w: w - 186 }
        const debajo = r.parrafo(juntar.format(ganan.map((quien) => quien.nombre)), alLado.x, y + 20, alLado.w, { letra: GRITON, tam: 46, interlinea: 1.1, alto: 104 })
        const otro = r.parrafo(nombre, alLado.x, debajo + 8, alLado.w, { letra: TEXTO, peso: 800, tam: 25, color, alto: 60 })
        r.parrafo(motivo, alLado.x, otro + 6, alLado.w, { letra: TEXTO, tam: 21, interlinea: 1.25, alto: 84 })
      })
    })
  }

  for (const signos of enTrozos(horoscopo(viaje, { version }), 10)) {
    await hoja((r, numero) => {
      pagina(r, numero)
      r.caja('#2a2350', 0, 0, ANCHO, 190)
      for (let i = 0; i < 40; i++) r.caja(AMARILLO, azares.tirar() * ANCHO, azares.tirar() * 180, 4, 4)
      r.escribir('Horóscopo viajero', 44, { letra: REVISTA, peso: 900, tam: 88, color: '#ffffff', ancho: ANCHO - M * 2 })
      const columnasDe = signos.length > 5 ? 2 : 1
      const filas = Math.ceil(signos.length / columnasDe)
      const paso = Math.min(210, 880 / filas)
      signos.forEach(({ quien, texto }, i) => {
        const w = columnasDe === 1 ? ANCHO - M * 2 : 440
        const x = M + (i % columnasDe) * (w + 24)
        const y = 222 + Math.floor(i / columnasDe) * paso
        const lado = paso - 22
        r.caja(['#cfe3dc', '#f3dcae', '#e6cfe8', '#cfe0ef', '#f2cdbf'][i % 5], x, y, lado, lado)
        r.pegar(quien, x + lado / 2, y + lado, lado * 0.8)
        const debajo = r.escribir(quien.nombre, y + 4, { letra: REVISTA, peso: 900, tam: 42, x: x + lado + 22, alinear: 'left', ancho: w - lado - 30 })
        r.parrafo(texto, x + lado + 22, debajo + 8, w - lado - 30, { letra: TEXTO, tam: columnasDe === 1 ? 31 : 25, interlinea: 1.25, alto: lado - 56 })
      })
      const y = 222 + filas * paso + 6
      const alto = Math.min(300, ALTO - 58 - 30 - y)
      const moroso = deudas && quienMasDebe(viaje, saldos)
      r.caja(AMARILLO, M, y, ANCHO - M * 2, alto)
      if (alto > 90) {
        const texto = moroso
          ? `Se busca: ${dinero(moroso.centimos)}. Vistos por última vez en la cartera de ${moroso.quien.nombre}.`
          : 'Se busca destino para el próximo viaje. Razón: en el grupo.'
        r.escribir('ANUNCIOS POR PALABRAS', y + 16, { letra: TEXTO, peso: 800, tam: 20, color: ROSA, ancho: 600 })
        const letra = { letra: REVISTA, peso: 900, tam: 46, interlinea: 1.15 }
        const aire = Math.max(0, alto - 66 - r.medir(texto, ANCHO - M * 2 - 120, letra)) / 2
        r.parrafo(texto, M + 60, y + 48 + aire, ANCHO - M * 2 - 120, { ...letra, alinear: 'center', alto: alto - 60 })
      }
    })
  }

  // Contraportada
  await hoja((r) => {
    r.imagen(paisaje, 0, 0, ANCHO, ALTO)
    const deEsta = gente.slice(0, 7)
    const paso = Math.min(190, 900 / deEsta.length)
    deEsta.forEach((quien, i) => r.pegar(quien, ANCHO / 2 + (i - (deEsta.length - 1) / 2) * paso, ALTO - 170 - (i % 2) * 22, 236, { vista: 'cuerpo', borde: 5 }))
    r.escribir('¿Y el próximo, cuándo?', 110, { letra: REVISTA, peso: 900, tam: 116, lineas: 2, ancho: ANCHO - 120 })
    r.escribir('Lo de «ya quedaremos» no cuenta.', 400, { letra: TEXTO, peso: 500, tam: 38, ancho: ANCHO - 120 })
    r.caja('#fffdf9', 0, ALTO - 110, ANCHO, 110)
    r.ponerLogo(ANCHO / 2 - 118, ALTO - 85, 60)
  })
  return acabar()
}
