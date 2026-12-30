// El álbum de recortes en PDF: fotos pegadas con celo, notas a mano y tiques.
import { tituloDelDia } from '../album/dia.js'
import { TEXTO, TINTA, TITULOS } from '../dibujo/papel.js'
import { partesDelDia, rango } from '../viajes/fechas.js'
import { TRANSPORTES } from '../viajes/transportes.js'
import { PEGATINAS, PIES, azar, ciudadDe, diaYMes, dinero, premiosDe } from './frases.js'
import { ALTO, ANCHO, cuaderno } from './hojas.js'
import { BOLI, CINTAS, MANO, MAQUINA, ROJO, ROTULO } from './recortes.js'

const FOTOS_POR_DIA = 10
const TITULO = 190 // lo que ocupa el nombre de cada día
const ABAJO = 1310
const HUECO = 44
const POCAS = 4 // con estas piezas o menos, un día se pone en tres columnas y ocupa media hoja
const MEDIA = [330, 260, 250]
const GRANDE = 640 // y si se queda solo y tiene una única foto, así de ancha
const SIN_FOTO = ['Sin fotos: tendréis que creernos', 'Foto no disponible. Esto es lo que recordamos', 'Reconstrucción de los hechos']
const PASTEL = ['#cfe3dc', '#f3dcae', '#e6cfe8', '#cfe0ef', '#f2cdbf', '#dfe3bf']

const enTrozos = (lista, n) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, (i + 1) * n))

function pagina(r, numero) {
  r.caja('#f5ecd9', 0, 0, ANCHO, ALTO)
  r.papelViejo(0, 0, ANCHO, ALTO)
  r.ponerLogo(64, ALTO - 76, 38)
  r.escribir(`– ${numero} –`, ALTO - 84, { letra: MANO, peso: 700, tam: 38, x: ANCHO / 2, ancho: 200, color: BOLI })
}

// Una tarjeta de embarque o el billete de lo que toque
function billete(r, x, y, giro, { tipo, origen, destino, fecha_salida: fecha, hora_salida: hora }, cuantos) {
  r.girar(x, y, giro, () => {
    r.conSombra(14, () => {
      r.redondeada(0, 0, 560, 196, 14)
      r.c.fillStyle = '#fdf3d8'
      r.c.fill()
    })
    const alLado = { x: 26, alinear: 'left', ancho: 390 }
    r.escribir(tipo === 'avion' ? 'TARJETA DE EMBARQUE' : `BILLETE · ${TRANSPORTES[tipo].nombre.toUpperCase()}`, 20, { ...alLado, letra: TEXTO, peso: 800, tam: 18, color: '#2f6aa3' })
    r.escribir(`${origen} → ${destino}`, 46, { ...alLado, letra: TITULOS, peso: 800, tam: 52 })
    r.escribir([diaYMes(fecha).toUpperCase(), hora, `GRUPO DE ${cuantos}`].filter(Boolean).join(' · '), 116, { ...alLado, letra: MAQUINA, peso: 400, tam: 22 })
    r.escribir('ASIENTO: donde cupimos', 148, { ...alLado, letra: MAQUINA, peso: 400, tam: 22 })
    r.discontinua(434, 10, 434, 186)
    for (let i = 0, abajo = 20; abajo < 172; i++) {
      const grueso = [5, 2, 3, 6, 2][i % 5]
      r.caja(TINTA, 462, abajo, 72, grueso)
      abajo += grueso + [4, 5, 3][i % 3]
    }
  })
}

/* ---------- Lo que se pega en la hoja de cada día ---------- */

// Cada pieza sabe lo que mide para un ancho dado y cómo dibujarse
const piezaFoto = (r, { imagen, pie }, frase, azares) => {
  const [giro, color] = [azares.tirar() * 5 - 2.5, azares.elige(CINTAS)]
  const texto = pie || frase
  const altoFoto = (w) => (w - 32) * Math.min(1.12, Math.max(0.66, imagen.height / imagen.width))
  return {
    ancha: true,
    alto: (w) => r.altoPolaroid(w, altoFoto(w), texto),
    dibujar: (x, y, w) => r.polaroid(x, y, w, altoFoto(w), { pie: texto, giro, color, pintar: (...hueco) => r.imagen(imagen, ...hueco) }),
  }
}

const piezaPlanes = (r, planes, giro) => {
  const letra = { letra: MANO, peso: 700, tam: 38, interlinea: 1.02 }
  const lineas = planes.map(({ hora, actividad, transporte }) =>
    [hora, actividad ? actividad.titulo : `${TRANSPORTES[transporte.tipo].nombre}: ${transporte.origen} → ${transporte.destino}`].filter(Boolean).join('  '),
  )
  const alto = (w) => 84 + lineas.reduce((suma, linea) => suma + r.medir(linea, w - 84, letra) + 14, 0) + 18
  return {
    alto,
    dibujar: (x, y, w) =>
      r.girar(x + w / 2, y, giro, () => {
        const h = alto(w)
        r.c.translate(-w / 2, 0)
        r.rasgado(w, h, { color: '#fffbe9' })
        for (let raya = 74; raya < h - 20; raya += 39) r.caja('rgb(47 106 163 / 14%)', 0, raya, w, 2)
        r.escribir('El plan era este:', 16, { letra: MANO, peso: 700, tam: 40, x: 28, alinear: 'left', ancho: w - 50, color: ROJO })
        let abajo = 80
        for (const linea of lineas) {
          r.caja(BOLI, 28, abajo + 14, 13, 4)
          abajo = r.parrafo(linea, 54, abajo, w - 84, { ...letra, color: BOLI }) + 14
        }
        r.cinta(w / 2, 0, 120, 3, CINTAS[1])
      }),
  }
}

const piezaTique = (r, gastos, ciudad, giro) => {
  const vistos = gastos.toSorted((a, b) => b.centimos - a.centimos).slice(0, 5)
  const letra = { letra: MAQUINA, tam: 22, interlinea: 1.15 }
  const alto = (w) => 92 + vistos.reduce((suma, { concepto }) => suma + r.medir(concepto, w - 152, letra) + 8, 0) + (gastos.length > 5 ? 32 : 0) + 124
  return {
    alto,
    dibujar: (x, y, w) =>
      r.girar(x + w / 2, y, giro, () => {
        r.c.translate(-w / 2, 0)
        r.rasgado(w, alto(w), { picos: true })
        const [izquierda, derecha] = [{ x: 24, alinear: 'left' }, { x: w - 24, alinear: 'right', ancho: 96 }]
        const maquina = { letra: MAQUINA, peso: 400, tam: 22 }
        r.escribir(`* ${ciudad.toUpperCase()} *`, 24, { ...maquina, tam: 28, x: w / 2, ancho: w - 40 })
        let abajo = 78
        for (const { concepto, centimos } of vistos) {
          r.escribir(dinero(centimos), abajo - 2, { ...maquina, ...derecha })
          abajo = r.parrafo(concepto, 24, abajo, w - 152, letra) + 8
        }
        if (gastos.length > 5) {
          r.escribir(`…y ${gastos.length - 5} más`, abajo - 2, { ...maquina, ...izquierda, ancho: w - 48 })
          abajo += 32
        }
        r.discontinua(24, abajo + 6, w - 24, abajo + 6)
        r.escribir('TOTAL', abajo + 16, { ...maquina, ...izquierda, tam: 28, ancho: 110 })
        r.escribir(dinero(gastos.reduce((suma, { centimos }) => suma + centimos, 0)), abajo + 16, { ...maquina, ...derecha, tam: 28, ancho: w - 170 })
        r.escribir('NO SE ADMITEN LLANTOS', abajo + 64, { ...maquina, tam: 19, x: w / 2, ancho: w - 48 })
      }),
  }
}

// En una columna estrecha, lo escrito va debajo
const piezaPegatina = (r, quien, { cambio, texto }, giro) => ({
  alto: (w) => (w < 300 ? 290 : 268),
  dibujar: (x, y, w) => {
    const letra = { letra: MANO, peso: 700, tam: 40, interlinea: 1, color: BOLI }
    if (w < 300) {
      r.pegar(quien, x + w / 2, y + 200, 150, { cambio, giro, borde: 6 })
      r.parrafo(texto(quien.nombre), x, y + 212, w, { ...letra, tam: 36, alinear: 'center', alto: 78 })
      return
    }
    r.pegar(quien, x + w * 0.27, y + 262, 178, { cambio, giro, borde: 6 })
    r.parrafo(texto(quien.nombre), x + w * 0.56, y + 46, w * 0.44, { ...letra, alto: 200 })
  },
})

// Reparte las piezas en columnas, siempre en la que va más corta. Las que no caben pasan a otra hoja.
// Devuelve [{ alto, columnas: [{ ancho, piezas: [{ pieza, y }] }] }]
export function repartir(piezas, anchos, alto) {
  const hojas = []
  let columnas
  const empezar = () => {
    columnas = anchos.map((ancho) => ({ ancho, y: 0, piezas: [] }))
    hojas.push(columnas)
  }
  empezar()
  for (const pieza of piezas) {
    const porCortas = columnas.toSorted((a, b) => a.y - b.y || (pieza.ancha ? b.ancho - a.ancho : a.ancho - b.ancho))
    let donde = porCortas.find((columna) => columna.y + pieza.alto(columna.ancho) <= alto)
    if (!donde) {
      if (columnas.some((columna) => columna.piezas.length > 0)) empezar()
      donde = columnas.toSorted((a, b) => (pieza.ancha ? b.ancho - a.ancho : a.ancho - b.ancho))[0]
    }
    donde.piezas.push({ pieza, y: donde.y })
    donde.y += pieza.alto(donde.ancho) + HUECO
  }
  return hojas.map((hoja) => ({ alto: Math.max(...hoja.map(({ y }) => y)) - HUECO, columnas: hoja }))
}

// Los días cortos comparten hoja
export const cabenJuntos = (trozos) => trozos.reduce((suma, { alto }) => suma + alto + TITULO, 0) <= ABAJO

/* ---------- El álbum entero ---------- */

// 'foto' es la de la portada; 'paisaje', el dibujo del viaje; 'postal', los dos lienzos de la postal: { cara, dorso }
export async function hacerAlbum(datos, { foto, paisaje, conGrupo, postal, version = 0 }) {
  const { viaje, transportes, gastos, premios } = datos
  const { dias, hoja, medidor, abrir, soltar, vaPor, acabar } = cuaderno(datos)
  const ciudad = ciudadDe(viaje.destino)
  const gente = viaje.participantes
  const azares = azar(`${viaje.id}-album-${version}`)

  await hoja((r) => {
    const { c, caja, girar } = r
    caja('#b98d5e', 0, 0, ANCHO, ALTO)
    r.papelViejo(0, 0, ANCHO, ALTO)
    caja('rgb(0 0 0 / 18%)', 86, 0, 12, ALTO)
    caja(TINTA, 0, 0, 86, ALTO)
    r.polaroid(196, 336, 690, 560, {
      pie: gente.length > 1 ? 'Antes de perdernos' : 'Antes de perderme',
      giro: -3,
      color: CINTAS[0],
      pintar: (x, y, w, h) => {
        r.imagen(foto, x, y, w, h)
        if (!conGrupo) return
        const deEsta = gente.slice(0, 7)
        const paso = Math.min(150, (w - 90) / deEsta.length)
        deEsta.forEach((quien, i) => r.pegar(quien, x + w / 2 + (i - (deEsta.length - 1) / 2) * paso, y + h + 6, paso * 1.35, { cambio: i % 4 === 2 ? 'grito' : undefined, borde: 3 }))
      },
    })
    girar(180, 90, 1.5, () => {
      r.rasgado(720, 226, { arriba: true })
      const rotulo = { letra: ROTULO, peso: 400, tam: 92, color: ROJO, x: 360, ancho: 640 }
      // Un nombre largo sale más pequeño: se baja para que no quede un hueco debajo
      const ocupa = r.escribir(ciudad, -5000, rotulo) + 5000
      r.escribir(ciudad, 14 + (103 - ocupa) * 0.6, rotulo)
      r.escribir(viaje.nombre, 128, { letra: MANO, peso: 700, tam: 44, color: '#2b3a55', x: 360, ancho: 650 })
      r.escribir(rango(viaje.fecha_inicio, viaje.fecha_fin), 174, { letra: MANO, peso: 500, tam: 34, color: '#2b3a55', x: 360, ancho: 650 })
    })
    const ida = transportes.toSorted((a, b) => a.fecha_salida.localeCompare(b.fecha_salida))[0]
    if (ida) billete(r, 150, 1130, -4, ida, gente.length)
    else r.pegar(azares.elige(gente), 330, 1350, 250, { giro: -5, borde: 7 })
    r.matasellos(830, 1180, 106, { alrededor: viaje.nombre, arriba: diaYMes(viaje.fecha_fin).toUpperCase(), abajo: viaje.fecha_fin.slice(0, 4), giro: 14, color: '#6d2114' })
    c.globalAlpha = 1
  })

  // Quién iba, con los premios que se llevó cada cual
  const dados = premiosDe(viaje, premios)
  for (const [vez, equipo] of enTrozos(gente, 9).entries()) {
    await hoja((r, numero) => {
      pagina(r, numero)
      r.girar(64, 50, -2, () => r.escribir(vez === 0 ? 'La cuadrilla' : 'Y más cuadrilla', 0, { letra: ROTULO, peso: 400, tam: 82, color: ROJO, x: 0, alinear: 'left', ancho: 700 }))
      const columnas = equipo.length <= 4 ? 2 : 3
      const filas = Math.ceil(equipo.length / columnas)
      const [ancho, alto] = columnas === 2 ? [340, 300] : equipo.length <= 6 ? [284, 290] : [264, 236]
      const [pasoX, pasoY] = [(ANCHO - 100) / columnas, Math.min(530, 1110 / filas)]
      equipo.forEach((quien, i) => {
        const enSuFila = Math.min(columnas, equipo.length - Math.floor(i / columnas) * columnas)
        const x = ANCHO / 2 + ((i % columnas) - (enSuFila - 1) / 2) * pasoX - ancho / 2
        const suyos = dados.filter(({ ganan }) => ganan.some(({ id }) => id === quien.id))
        const pie = suyos.length > 0 ? `${quien.nombre}, ${suyos.map(({ nombre }) => nombre[0].toLowerCase() + nombre.slice(1)).join(' y ')}` : quien.nombre
        r.polaroid(x, 220 + Math.floor(i / columnas) * pasoY + (i % 2) * 14, ancho, alto, {
          pie,
          giro: [-3, 2, -1.5, 3, -2.5][i % 5],
          color: CINTAS[i % CINTAS.length],
          pintar: (px, py, w, h) => {
            r.caja(PASTEL[i % PASTEL.length], px, py, w, h)
            r.pegar(quien, px + w / 2, py + h + 4, h * 0.76)
          },
        })
      })
    })
  }

  const pies = azares.baraja(PIES)
  const pegatinas = azares.baraja(PEGATINAS)
  const turno = azares.baraja(gente)
  let usados = 0
  // Sin fotos de ese día, un dibujo del grupo
  const piezaDibujo = (r, i) => ({
    ancha: true,
    alto: (w) => r.altoPolaroid(w, w * 0.6, SIN_FOTO[i % SIN_FOTO.length]),
    dibujar: (x, y, w) =>
      r.polaroid(x, y, w, w * 0.6, {
        pie: SIN_FOTO[i % SIN_FOTO.length],
        giro: i % 2 ? 2 : -2,
        color: CINTAS[i % CINTAS.length],
        pintar: (px, py, ancho, alto) => {
          r.imagen(paisaje, px, py, ancho, alto)
          const deEsta = turno.slice(0, 5)
          const paso = Math.min(100, (ancho - 60) / deEsta.length)
          deEsta.forEach((quien, n) => r.pegar(quien, px + ancho / 2 + (n - (deEsta.length - 1) / 2) * paso, py + alto + 4, paso * 1.3, { cambio: [undefined, 'grito', 'calor'][(n + i) % 3] }))
        },
      }),
  })
  const piezasDe = (r, { dia, planes }, abiertas, i) => {
    const deFotos = abiertas.map((una) => piezaFoto(r, una, pies[usados++ % pies.length], azares))
    if (deFotos.length === 0) deFotos.push(piezaDibujo(r, i))
    const deHoy = gastos.filter((gasto) => gasto.fecha === dia && !gasto.es_pago)
    const otras = [
      ...enTrozos(planes, 7).map((trozo) => piezaPlanes(r, trozo, azares.tirar() * 3 - 1.5)),
      deHoy.length > 0 && piezaTique(r, deHoy, ciudad, azares.tirar() * 4 - 2),
      piezaPegatina(r, turno[i % turno.length], pegatinas[i % pegatinas.length], i % 2 ? 6 : -6),
    ].filter(Boolean)
    // Foto, nota, foto, tique…
    const mezcla = []
    while (deFotos.length + otras.length > 0) mezcla.push(...deFotos.splice(0, 1), ...otras.splice(0, 1))
    return mezcla
  }
  const pintarDias = (r, numero, trozos) => {
    pagina(r, numero)
    const sobra = (ABAJO - trozos.reduce((suma, { alto }) => suma + alto + TITULO, 0)) / trozos.length
    let arriba = 0
    for (const { dia, sigue, alto, columnas, grande } of trozos) {
      const { weekday, day, month } = partesDelDia(dia)
      r.girar(64, arriba + 44, -2, () => r.escribir(sigue ? 'Y más' : tituloDelDia(viaje, dia), 0, { letra: ROTULO, peso: 400, tam: 82, color: ROJO, x: 0, alinear: 'left', ancho: 520 }))
      r.escribir(`${weekday}, ${day} ${month}`, arriba + 78, { letra: MANO, peso: 700, tam: 46, color: '#2b3a55', x: ANCHO - 66, alinear: 'right', ancho: 340 })
      grande?.dibujar((ANCHO - GRANDE) / 2, arriba + TITULO + 16, GRANDE)
      let x = 60
      for (const { ancho, piezas, y: fin } of columnas) {
        // El sitio que sobra se reparte entre las piezas, sin separarlas demasiado
        const aire = Math.min(90, (alto + sobra - fin + HUECO) / (piezas.length + 1))
        piezas.forEach(({ pieza, y }, n) => pieza.dibujar(x, arriba + TITULO + y + aire * (n + 0.4), ancho))
        x += ancho + (columnas.length > 2 ? 25 : 40)
      }
      arriba += TITULO + alto + sobra
    }
  }

  // Un día corto espera, con sus fotos abiertas, por si el siguiente cabe en la misma hoja
  let esperando = []
  let abiertasAun = []
  const pegarLasQueEsperan = async () => {
    // Si al final se queda solo, a lo grande
    if (esperando.length === 1) esperando = [esperando[0].solo ?? esperando[0]]
    if (esperando.length > 0) await hoja((r, numero) => pintarDias(r, numero, esperando))
    soltar(abiertasAun)
    esperando = []
    abiertasAun = []
  }
  for (const [i, deHoy] of dias.entries()) {
    vaPor(i)
    const abiertas = await abrir(deHoy.fotos.slice(0, FOTOS_POR_DIA))
    const piezas = piezasDe(medidor, deHoy, abiertas, i)
    const en = (anchos) => repartir(piezas, anchos, ABAJO - TITULO).map((trozo, n) => ({ ...trozo, dia: deHoy.dia, sigue: n > 0 }))
    const enDos = en(i % 2 ? [370, 480] : [480, 370])
    const aLoGrande = () => {
      const [grande, ...resto] = piezas
      const alto = grande.alto(GRANDE) + HUECO + 16
      const [debajo, ...mas] = repartir(resto, [480, 370], ABAJO - TITULO - alto)
      if (mas.length > 0 || debajo.alto > ABAJO - TITULO - alto) return null
      for (const columna of debajo.columnas) {
        columna.y += alto
        for (const puesta of columna.piezas) puesta.y += alto
      }
      return { ...debajo, alto: debajo.alto + alto, grande, dia: deHoy.dia }
    }
    const trozos = enDos.length === 1 && piezas.length <= POCAS ? en(i % 2 ? MEDIA.toReversed() : MEDIA).map((trozo) => ({ ...trozo, solo: (abiertas.length < 2 && aLoGrande()) || enDos[0] })) : enDos
    if (!cabenJuntos([...esperando, trozos[0]])) await pegarLasQueEsperan()
    for (const [n, trozo] of trozos.entries()) {
      if (n > 0) {
        await hoja((r, numero) => pintarDias(r, numero, esperando))
        esperando = []
      }
      esperando.push(trozo)
    }
    abiertasAun.push(...abiertas)
  }
  await pegarLasQueEsperan()

  // Y para acabar, la postal pegada por las dos caras
  await hoja((r, numero) => {
    pagina(r, numero)
    r.girar(64, 50, -2, () => r.escribir('Y se acabó', 0, { letra: ROTULO, peso: 400, tam: 82, color: ROJO, x: 0, alinear: 'left', ancho: 700 }))
    const pegada = (lienzo, x, y, alto, giro, color) => {
      const ancho = (alto * lienzo.width) / lienzo.height
      r.girar(x, y, giro, () => {
        r.conSombra(20, () => r.c.drawImage(lienzo, -ancho / 2, 0, ancho, alto))
        r.cinta(0, 0, 170, -giro, color)
      })
    }
    const dePie = postal.cara.height > postal.cara.width
    pegada(postal.cara, dePie ? 330 : 440, 210, dePie ? 640 : 500, -3, CINTAS[2])
    pegada(postal.dorso, 540, dePie ? 760 : 750, dePie ? 520 : 530, 2, CINTAS[1])
  })
  return acabar()
}
