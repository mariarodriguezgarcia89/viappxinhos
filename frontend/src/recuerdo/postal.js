// La postal del viaje, por las dos caras: una foto con el grupo y la carta del dorso.
import { ciudadDe, diaYMes } from './frases.js'
import { BOLI, FIRMA, MANO, ROTULO, recortes } from './recortes.js'
import { TEXTO, TINTA } from '../dibujo/papel.js'

export const LARGO = 1500
export const CORTO = 1050
const BORDE = 32
const TINTAS = ['#c2502f', '#7a3f8a', '#1f6b57', BOLI, TINTA, '#9a6500']
const CARAS = [undefined, 'mosqueo', 'grito', 'ojeras', 'amor', 'calor']

const encoger = (texto) => (texto.length > 18 ? `${texto.slice(0, 17)}…` : texto)

// 'foto' es una imagen del álbum o, si no hay, el paisaje del viaje. De pie si la foto está de pie.
export function pintarCara(lienzo, { viaje, foto, conGrupo }) {
  const dePie = foto.height > foto.width
  const [ancho, alto] = dePie ? [CORTO, LARGO] : [LARGO, CORTO]
  const { c, caja, escribir, imagen, pegar, girar, papelViejo } = recortes(lienzo, ancho, alto)
  caja('#fffdf7', 0, 0, ancho, alto)
  c.save()
  c.beginPath()
  c.rect(BORDE, BORDE, ancho - BORDE * 2, alto - BORDE * 2)
  c.clip()
  imagen(foto, BORDE, BORDE, ancho - BORDE * 2, alto - BORDE * 2)
  // Arriba, un poco de sombra para que el nombre se lea sobre cualquier foto
  const sombra = c.createLinearGradient(0, 0, 0, 420)
  sombra.addColorStop(0, 'rgb(12 30 40 / 55%)')
  sombra.addColorStop(1, 'rgb(12 30 40 / 0%)')
  c.fillStyle = sombra
  c.fillRect(0, 0, ancho, 420)

  if (conGrupo) {
    const gente = viaje.participantes
    const porFila = dePie ? 5 : 7
    const filas = Math.ceil(gente.length / porFila)
    for (let fila = filas - 1; fila >= 0; fila--) {
      const deEsta = gente.slice(fila * porFila, (fila + 1) * porFila)
      const paso = Math.min(270, (ancho - 180) / deEsta.length)
      deEsta.forEach((quien, i) => {
        const x = ancho / 2 + (i - (deEsta.length - 1) / 2) * paso + (fila % 2) * (paso / 3)
        pegar(quien, x, alto - BORDE + 6 - fila * 130, paso * 1.12, { giro: [-3, 2, -1, 3, -2][i % 5], cambio: i % 4 === 2 ? 'grito' : undefined, borde: 5 })
      })
    }
  }
  c.restore()
  girar(BORDE + 44, BORDE + 24, -3, () => {
    c.shadowColor = 'rgb(0 0 0 / 45%)'
    c.shadowBlur = 18
    c.shadowOffsetY = 6
    escribir(ciudadDe(viaje.destino), 14, { letra: ROTULO, peso: 400, tam: 140, color: '#fffdf7', x: 0, alinear: 'left', ancho: ancho - 200 })
  })
  papelViejo(0, 0, ancho, alto)
}

export function pintarDorso(lienzo, { viaje, carta: { saludo, texto, despedida } }) {
  const { c, caja, escribir, parrafo, medir, girar, conSombra, pegar, matasellos, corazon, papelViejo } = recortes(lienzo, LARGO, CORTO)
  caja('#f7efdc', 0, 0, LARGO, CORTO)
  caja('rgb(23 48 43 / 33%)', 830, 90, 3, 850)
  escribir('TARJETA POSTAL · CORREO AÉREO', 975, { letra: TEXTO, peso: 600, tam: 18, color: 'rgb(23 48 43 / 60%)', x: 1150, ancho: 500 })

  const gente = viaje.participantes
  girar(76, 60, -1.2, () => {
    // La letra más grande con la que cabe todo encima de las firmas
    const maximo = gente.length > 6 ? 690 : 770
    let tam = 56
    const ocupa = () => {
      const carta = { letra: MANO, peso: 500, tam, interlinea: 1.1 }
      return medir(`${saludo}\n${texto}`, 710, carta) + medir(despedida, 710, { ...carta, peso: 700, tam: tam * 1.1 })
    }
    while (tam > 20 && ocupa() > maximo) tam -= 1
    const y = parrafo(`${saludo}\n${texto}`, 0, 0, 710, { letra: MANO, peso: 500, tam, interlinea: 1.1, color: BOLI })
    parrafo(despedida, 0, y + 6, 710, { letra: MANO, peso: 700, tam: tam * 1.1, interlinea: 1.1, color: BOLI })
  })
  // Las firmas, cada una con su letra y su color
  const porFila = Math.min(6, Math.max(3, Math.ceil(gente.length / Math.ceil(gente.length / 6))))
  gente.slice(0, 18).forEach(({ nombre }, i) => {
    const filas = Math.ceil(Math.min(18, gente.length) / porFila)
    const hueco = 720 / porFila
    const x = 80 + (i % porFila) * hueco + hueco / 2
    const y = 950 - (filas - Math.floor(i / porFila) - 1) * 74
    girar(x, y, [-6, 4, -3, 5, -5, 3][i % 6], () => {
      const color = TINTAS[i % TINTAS.length]
      escribir(encoger(nombre), -62, { letra: i % 2 ? FIRMA : MANO, peso: i % 2 ? 400 : 700, tam: i % 2 ? 64 : 54, color, x: 0, ancho: hueco - 16 })
      c.globalAlpha = 0.4
      caja(color, -hueco * 0.36, 8, hueco * 0.72, 3)
    })
  })

  // La dirección
  ;['Para: nosotros,', 'dentro de diez años', 'C/ de la Nostalgia, s/n', '(3.º sin ascensor)'].forEach((linea, i) => {
    escribir(linea, 480 + i * 82, { letra: MANO, peso: 500, tam: 52, color: BOLI, x: 884, alinear: 'left', ancho: 540 })
    caja('rgb(23 48 43 / 27%)', 880, 548 + i * 82, 540, 3)
  })

  // Un sello por cabeza
  const [columnas, lado] = gente.length <= 6 ? [3, 136] : [4, 104]
  gente.slice(0, columnas * (columnas === 3 ? 2 : 3)).forEach((quien, i) => {
    const x = 1436 - columnas * (lado + 10) + (i % columnas) * (lado + 10)
    const y = 66 + Math.floor(i / columnas) * (lado + 12)
    conSombra(4, () => caja('#ffffff', x, y, lado, lado))
    // Los dientes: mordiscos del color de la postal
    c.fillStyle = '#f7efdc'
    for (let n = 0; n <= 8; n++) {
      for (const [dx, dy] of [[(n * lado) / 8, 0], [(n * lado) / 8, lado], [0, (n * lado) / 8], [lado, (n * lado) / 8]]) {
        c.beginPath()
        c.arc(x + dx, y + dy, lado / 28, 0, Math.PI * 2)
        c.fill()
      }
    }
    const margen = lado * 0.09
    c.save()
    c.beginPath()
    c.rect(x + margen, y + margen, lado - margen * 2, lado - margen * 2)
    c.clip()
    caja(['#e9b44c', '#b98bc4', '#8dbba6', '#7fb0d8', '#e58f6f', '#c9b98a'][i % 6], x, y, lado, lado)
    pegar(quien, x + lado / 2, y + lado * 1.06, lado * 0.86, { cambio: CARAS[i % CARAS.length] })
    escribir(`${i + 1} €`, y + margen + 2, { peso: 800, tam: lado * 0.13, color: '#ffffff', x: x + lado - margen - 5, alinear: 'right', ancho: 50 })
    c.restore()
  })
  const izquierda = 1436 - columnas * (lado + 10)
  matasellos(izquierda - 20, 150, 96, { alrededor: viaje.nombre, arriba: diaYMes(viaje.fecha_fin).toUpperCase(), abajo: viaje.fecha_fin.slice(0, 4), giro: -14 })
  c.save()
  c.strokeStyle = TINTA
  c.globalAlpha = 0.5
  c.lineWidth = 4
  for (let n = 0; n < 4; n++) {
    c.beginPath()
    c.moveTo(izquierda + 78, 122 + n * 18)
    for (let x = izquierda + 78; x < 1460; x += 52) c.bezierCurveTo(x + 17, 122 + n * 18 - 16, x + 35, 122 + n * 18 + 16, x + 52, 122 + n * 18)
    c.stroke()
  }
  c.restore()
  corazon(1330, 884, 100)
  papelViejo(0, 0, LARGO, CORTO)
}
