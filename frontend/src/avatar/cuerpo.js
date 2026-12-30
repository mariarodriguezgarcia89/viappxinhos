// El cuerpo del personaje: ropa, brazos, piernas y lo que lleva. El retrato es este mismo dibujo,
// cortado por el pecho. Mira de frente, y al andar va hacia la derecha.

import { ICONOS } from '../dibujo/iconos.js'
import { CREMA, OSCURO, caja, ovalo, par } from './formas.js'

const CINTURA = 288 // donde empiezan las piernas

/* ---------- Medidas ---------- */

// Medio ancho de hombros, pecho, cintura y cadera; grosor de brazos y piernas.
export const CUERPOS = {
  media: { nombre: 'Medio', hombro: 54, pecho: 48, cintura: 44, cadera: 45, grosorBrazo: 21, grosorPierna: 28 },
  fino: { nombre: 'Delgado', hombro: 44, pecho: 38, cintura: 33, cadera: 36, grosorBrazo: 16, grosorPierna: 22 },
  curvas: { nombre: 'Con curvas', hombro: 46, pecho: 42, cintura: 33, cadera: 50, grosorBrazo: 18, grosorPierna: 28 },
  fuerte: { nombre: 'Fuerte', hombro: 68, pecho: 60, cintura: 47, cadera: 45, grosorBrazo: 30, grosorPierna: 30 },
  grande: { nombre: 'Grande', hombro: 60, pecho: 60, cintura: 68, cadera: 62, grosorBrazo: 27, grosorPierna: 36 },
}
export const ALTURAS = {
  media: { nombre: 'Media', piernas: 166 },
  baja: { nombre: 'Baja', piernas: 136 },
  alta: { nombre: 'Alta', piernas: 194 },
}

// Todo lo que hace falta para colocar el cuerpo. 'paso' va de 0 a 1 y es null si está quieto;
// 'levanta', si lleva algo en alto con la mano derecha.
export function medir(cuerpo, altura, { paso = null, levanta = false } = {}) {
  const fase = paso === null ? 0 : paso * 2 * Math.PI
  const anda = paso === null ? 0 : 1
  const fuera = Math.max(cuerpo.hombro, cuerpo.cintura) + 3
  const vaiven = Math.sin(fase) * anda
  const brazo = (lado) => {
    const mueve = -lado * vaiven
    const hombro = [100 + lado * (cuerpo.hombro - 9), 187]
    if (levanta && lado > 0) return [hombro, [100 + fuera + 5, 234], [100 + fuera + 17, 200]]
    return [hombro, [100 + lado * fuera + mueve * 7, 233], [100 + lado * (fuera + 1) + mueve * 24, 276 - Math.abs(mueve) * 5]]
  }
  const pies = CINTURA + altura.piernas
  const pierna = (lado) => {
    const cadera = 100 + (lado * cuerpo.cadera) / 2
    const pie = cadera + lado * vaiven * 36
    const alza = Math.max(0, Math.cos(fase) * lado) * 16 * anda
    return {
      cadera,
      rodilla: [(cadera + pie) / 2 + alza * 0.9, CINTURA + altura.piernas * 0.47 - alza * 0.4],
      pie: [pie, pies - alza],
    }
  }
  return { ...cuerpo, brazo, pierna, pies, anda, bote: -Math.abs(vaiven) * 4 }
}

/* ---------- Brazos y piernas ---------- */

const linea = (puntos) => `M${puntos.map(([x, y]) => `${x} ${y}`).join('L')}`
const entre = ([x1, y1], [x2, y2], t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]

// Un brazo con su borde, para que se distinga del tronco. 'manga': 'nada', 'corta' o 'larga'.
export function brazo(p, m, lado, manga, tatuado, colores = {}) {
  const [hombro, codo, mano] = m.brazo(lado)
  const { ropa = p.ropa, sombra = p.ropaSombra, borde = p.ropaOscura } = colores
  const piel = lado < 0 ? p.pielMedia : p.piel
  const tela = lado < 0 ? sombra : ropa
  const formas = [
    { d: linea([hombro, codo, mano]), c: p.pielOscura, g: m.grosorBrazo + 3 },
    { d: linea([hombro, codo, mano]), c: piel, g: m.grosorBrazo - 1 },
    { d: ovalo(mano[0], mano[1] + 3, m.grosorBrazo / 2 + 0.5), c: piel },
  ]
  if (tatuado) {
    const dibujos = [0.15, 0.3, 0.45, 0.6, 0.75].flatMap((t, i) => {
      const [x, y] = entre(codo, mano, t)
      const r = m.grosorBrazo / 2 - 3
      return [`M${x - r} ${y + (i % 2) * 3}L${x + r} ${y + 3 - (i % 2) * 4}`]
    })
    formas.push({ d: dibujos.join(''), c: p.tatuaje, g: 2.2, sobre: [piel] })
  }
  if (manga !== 'nada') {
    const puntos = manga === 'larga' ? [hombro, codo, entre(codo, mano, 0.8)] : [hombro, entre(hombro, codo, 0.72)]
    formas.push({ d: linea(puntos), c: borde, g: m.grosorBrazo + 8 }, { d: linea(puntos), c: tela, g: m.grosorBrazo + 4 })
  }
  return formas
}

const zapato = (x, y, alto = 13) => `M${x - 12} ${y}L${x - 12} ${y - alto}L${x + 8} ${y - alto}L${x + 12} ${y - 9}L${x + 20} ${y - 6}L${x + 20} ${y}Z`
export const CALZADOS = {
  zapatillas: {
    nombre: 'Zapatillas',
    formas: (p, x, y) => [
      { d: zapato(x, y), c: p.calzado },
      { d: `M${x - 12} ${y - 2}L${x + 20} ${y - 2}`, c: p.calzadoOscuro, g: 3.6 },
      { d: `M${x + 1} ${y - 10}L${x + 7} ${y - 7}`, c: p.calzadoOscuro, g: 2 },
    ],
  },
  botas: {
    nombre: 'Botas',
    porFuera: true,
    formas: (p, x, y) => [
      { d: zapato(x, y, 34), c: p.calzado },
      { d: `M${x - 12} ${y - 32}L${x + 9} ${y - 32}M${x - 12} ${y - 2}L${x + 20} ${y - 2}`, c: p.calzadoOscuro, g: 4 },
    ],
  },
  chanclas: {
    nombre: 'Chanclas',
    formas: (p, x, y) => [
      { d: zapato(x, y - 2, 11), c: p.piel },
      { d: `M${x} ${y - 10}L${x + 13} ${y - 5}`, c: p.calzado, g: 4 },
      { d: `M${x - 12} ${y - 2}L${x + 20} ${y - 2}`, c: p.calzado, g: 4 },
    ],
  },
  calcetines: {
    nombre: 'Chanclas con calcetín',
    porFuera: true,
    formas: (p, x, y) => [
      { d: zapato(x, y - 2, 32), c: CREMA },
      { d: `M${x - 11} ${y - 28}L${x + 7} ${y - 28}`, c: '#c23f3f', g: 3 },
      { d: `M${x} ${y - 11}L${x + 14} ${y - 5}M${x - 12} ${y - 2}L${x + 20} ${y - 2}`, c: p.calzado, g: 4.4 },
    ],
  },
}

// Una pierna hasta 'largo' (1 es el tobillo), más ancha arriba.
function pernera(m, lado, ancho, largo, vuelo = 0) {
  const { cadera, rodilla, pie } = m.pierna(lado)
  const tobillo = [pie[0], pie[1] - 8]
  const medio = m.cadera / 2
  const arriba = `M${cadera - medio} ${CINTURA - 4}L${cadera + medio} ${CINTURA - 4}`
  if (largo <= 0.5) {
    const fin = entre([cadera, CINTURA], rodilla, largo * 2)
    const r = ancho / 2 + 4
    return `${arriba}L${fin[0] + r} ${fin[1]}L${fin[0] - r} ${fin[1]}Z`
  }
  const fin = entre(rodilla, tobillo, largo * 2 - 1)
  const [r, t] = [ancho / 2, ancho / 2 - 2 + vuelo]
  return (
    `${arriba}L${rodilla[0] + r} ${rodilla[1]}L${fin[0] + t} ${fin[1]}` +
    `L${fin[0] - t} ${fin[1]}L${rodilla[0] - r} ${rodilla[1]}Z`
  )
}

const tela = (p, lado) => (lado < 0 ? p.pantalonSombra : p.pantalon)
// Une las dos perneras por arriba
const entrepierna = (p, m) => [
  { d: `M${100 - m.cadera / 2} ${CINTURA - 4}L${100 + m.cadera / 2} ${CINTURA - 4}L${106} ${CINTURA + 24}L${94} ${CINTURA + 24}Z`, c: p.pantalon, sobre: [null] },
  { d: `M100 ${CINTURA + 6}L100 ${CINTURA + 24}`, c: p.pantalonOscuro, g: 2.2 },
]
const costura = (p, m, lado, g = 2.4) => {
  const { cadera, rodilla, pie } = m.pierna(lado)
  const r = m.grosorPierna / 2 - 3
  return { d: linea([[cadera + lado * (m.cadera / 2 - 3), CINTURA], [rodilla[0] + lado * r, rodilla[1]], [pie[0] + lado * (r - 2), pie[1] - 14]]), c: p.pantalonClaro, g }
}

// 'pierna' se llama una vez por lado y 'encima', al final.
export const PANTALONES = {
  largo: { nombre: 'Largo', pierna: (p, m, lado) => [{ d: pernera(m, lado, m.grosorPierna, 1), c: tela(p, lado) }] },
  ancho: {
    nombre: 'Anchos',
    pierna: (p, m, lado) => {
      const { rodilla: [x, y], pie } = m.pierna(lado)
      const bajos = pie[1] - 14
      return [
        { d: pernera(m, lado, m.grosorPierna + 15, 1, 3), c: tela(p, lado) },
        { d: `M${x - 11} ${y}L${x + 7} ${y + 6}M${pie[0] - 12} ${bajos - 10}L${pie[0] + 8} ${bajos - 5}M${pie[0] - 6} ${bajos + 1}L${pie[0] + 13} ${bajos - 3}`, c: p.pantalonOscuro, g: 2.4 },
      ]
    },
  },
  corto: { nombre: 'Corto', pierna: (p, m, lado) => [{ d: pernera(m, lado, m.grosorPierna, 0.36), c: tela(p, lado) }] },
  campana: { nombre: 'De campana', pierna: (p, m, lado) => [{ d: pernera(m, lado, m.grosorPierna, 1, 9), c: tela(p, lado) }] },
  rotos: {
    nombre: 'Rotos',
    pierna: (p, m, lado) => {
      const [x, y] = m.pierna(lado).rodilla
      return [
        { d: pernera(m, lado, m.grosorPierna, 1), c: tela(p, lado) },
        { d: `M${x - 7} ${y - 2}L${x + 7} ${y}M${x - 5} ${y + 5}L${x + 8} ${y + 6}`, c: p.piel, g: 3.6 },
      ]
    },
  },
  chandal: {
    nombre: 'De chándal',
    pierna: (p, m, lado) => [{ d: pernera(m, lado, m.grosorPierna, 1), c: tela(p, lado) }, costura(p, m, lado, 4.4)],
  },
  falda: {
    nombre: 'Falda',
    pierna: () => [],
    encima: (p, m) => falda(m, 0.38, p.pantalon, p.pantalonSombra),
  },
}

function falda(m, largo, color, sombra) {
  const bajo = CINTURA + (m.pies - CINTURA) * largo
  const [a, b] = [m.cadera, m.cadera + 14]
  return [
    { d: `M${100 - a} ${CINTURA - 6}L${100 + a} ${CINTURA - 6}L${100 + b} ${bajo}Q100 ${bajo + 7} ${100 - b} ${bajo}Z`, c: color },
    { d: `M${100 - a} ${CINTURA - 6}L${100 - a + 16} ${CINTURA - 6}L${100 - b + 20} ${bajo + 3}L${100 - b} ${bajo}Z`, c: sombra },
    { d: `M${100 - 8} ${CINTURA + 8}L${100 - 12} ${bajo + 2}M${100 + 22} ${CINTURA + 8}L${100 + 30} ${bajo + 1}`, c: sombra, g: 2.2 },
  ]
}

export function piernas(p, m, pantalon, calzado) {
  return [
    ...[-1, 1].flatMap((lado) => {
      const { pie } = m.pierna(lado)
      return [
        { d: pernera(m, lado, m.grosorPierna - 5, 1), c: lado < 0 ? p.pielMedia : p.piel },
        ...(calzado.porFuera ? [] : calzado.formas(p, pie[0], pie[1])),
        ...pantalon.pierna(p, m, lado),
        ...(calzado.porFuera ? calzado.formas(p, pie[0], pie[1]) : []),
      ]
    }),
    ...(pantalon.encima?.(p, m) ?? entrepierna(p, m)),
  ]
}

/* ---------- Ropa ---------- */

export const cuello = (p) => [
  { d: 'M84 128L84 172Q100 190 116 172L116 128Z', c: p.pielSombra },
  { d: 'M84 128L84 146C94 154 106 154 116 146L116 128Z', c: p.pielOscura },
]

const tronco = (m) => {
  const { hombro: h, pecho: p, cintura: c, cadera: k } = m
  return (
    `M80 164Q100 186 120 164L${100 + h - 4} 174Q${100 + h} 177 ${100 + h} 188L${100 + p} 214L${100 + c} 252L${100 + k} 294L${100 - k} 294L${100 - c} 252L${100 - p} 214L${100 - h} 188` +
    `Q${100 - h} 177 ${100 - h + 4} 174Z`
  )
}
const sombraTronco = (m) => {
  const { hombro: h, pecho: p, cintura: c, cadera: k } = m
  return `M${100 - h} 170L${100 - h + 16} 172L${100 - p + 15} 214L${100 - c + 13} 252L${100 - k + 15} 296L0 296L0 170Z`
}
const base = (p, m) => [
  { d: tronco(m), c: p.ropa },
  { d: sombraTronco(m), c: p.ropaSombra, sobre: [p.ropa] },
]
const escote = (c, g = 6) => ({ d: 'M79 165C87 182 113 182 121 165', c, g })
const bajo = (p, m) => ({ d: `M${100 - m.cadera} 291L${100 + m.cadera} 291`, c: p.ropaOscura, g: 2.6, sobre: [p.ropa, p.ropaSombra] })

const conTirantes = (m) =>
  `M72 172L84 168C86 192 92 202 100 202C108 202 114 192 116 168L128 172C128 192 ${100 + m.pecho - 5} 204 ${100 + m.pecho} 214` +
  `L${100 + m.cintura} 252L${100 + m.cadera} 294L${100 - m.cadera} 294L${100 - m.cintura} 252L${100 - m.pecho} 214C${100 - m.pecho + 5} 204 72 192 72 172Z`
const alAire = (p, m) => [
  { d: tronco(m), c: p.piel },
  { d: sombraTronco(m), c: p.pielMedia, sobre: [p.piel] },
  { d: 'M80 164C86 178 114 178 120 164Q112 172 100 172Q88 172 80 164Z', c: p.pielSombra },
  { d: conTirantes(m), c: p.ropa },
  { d: sombraTronco(m), c: p.ropaSombra, sobre: [p.ropa] },
  { d: 'M84 168C86 192 92 202 100 202C108 202 114 192 116 168', c: p.ropaOscura, g: 2.4 },
]

const FLOR = (x, y) => `${caja(x - 2, y - 6, 4, 12)}${caja(x - 6, y - 2, 12, 4)}`
const FLORES = [[70, 196], [92, 214], [122, 200], [140, 222], [66, 236], [104, 248], [130, 262], [80, 272], [112, 226], [150, 250], [52, 214], [50, 264], [46, 192], [156, 194], [150, 214]]

// 'manga' es lo que tapa el brazo; 'estampa', si admite un dibujo en el pecho, y 'tela', el dibujo
// que siguen las mangas.
export const ROPAS = {
  camiseta: {
    nombre: 'Camiseta',
    manga: 'corta',
    estampa: true,
    formas: (p, m) => [...base(p, m), bajo(p, m), escote(p.ropaClara)],
  },
  mangalarga: {
    nombre: 'De manga larga',
    manga: 'larga',
    estampa: true,
    formas: (p, m) => [...base(p, m), bajo(p, m), escote(p.ropaClara)],
  },
  rayas: {
    nombre: 'De rayas',
    manga: 'larga',
    formas: (p, m) => [
      ...base(p, m),
      ...ROPAS.rayas.tela(p),
      escote(p.ropaOscura, 5),
    ],
    tela: (p) => [
      { d: [184, 200, 216, 232, 248, 264, 280].map((y) => caja(0, y, 200, 6)).join(''), c: p.detalle, sobre: [p.ropa, p.ropaSombra] },
    ],
  },
  sudadera: {
    nombre: 'Sudadera',
    manga: 'larga',
    estampa: true,
    formas: (p, m) => [
      ...base(p, m),
      { d: `M${100 - m.cadera} 288L${100 + m.cadera} 288`, c: p.ropaOscura, g: 7, sobre: [p.ropa, p.ropaSombra] },
      { d: 'M72 278L78 252L122 252L128 278', c: p.ropaOscura, g: 2.4 },
      { d: 'M66 176C62 160 66 148 80 148L86 160Q100 180 114 160L120 148C134 148 138 160 134 176C124 192 76 192 66 176Z', c: p.ropaSombra },
      { d: 'M80 156C82 176 92 182 100 183C108 182 118 176 120 156', c: p.ropaOscura, g: 4 },
      { d: 'M84 188L83 206M116 188L117 206', c: p.detalle, g: 2.8 },
    ],
  },
  camisa: {
    nombre: 'Camisa',
    manga: 'larga',
    formas: (p, m) => [
      ...base(p, m),
      { d: 'M100 182L100 294', c: p.ropaOscura, g: 2.4 },
      { d: [196, 214, 232, 250, 268].map((y) => caja(102, y, 4, 2)).join(''), c: p.detalle },
      ...par({ d: 'M82 158L68 174L86 194L100 180Z', c: p.ropaClara }),
      ...par({ d: 'M69 175L86 194L99 181', c: p.ropaOscura, g: 2.4 }),
    ],
  },
  abierta: {
    nombre: 'Camisa abierta',
    manga: 'corta',
    formas: (p, m) => [
      ...base(p, m),
      { d: 'M84 170L76 294L124 294L116 170Q100 188 84 170Z', c: p.camiseta },
      escote(p.camisetaSombra, 3),
      ...par({ d: 'M84 176L76 294', c: p.ropaOscura, g: 2.4 }),
      ...par({ d: 'M82 158L68 172L80 192L88 176Z', c: p.ropaClara }),
    ],
  },
  flores: {
    nombre: 'Hawaiana',
    manga: 'corta',
    formas: (p, m) => [
      ...base(p, m),
      ...ROPAS.flores.tela(p),
      { d: 'M84 166L100 206L116 166Q100 184 84 166Z', c: p.piel },
      { d: 'M100 206L100 294', c: p.ropaOscura, g: 2.2 },
      ...par({ d: 'M82 160L68 174L84 196L98 200L86 176Z', c: p.ropaClara }),
    ],
    tela: (p) => [
      { d: FLORES.map(([x, y]) => FLOR(x, y)).join(''), c: p.detalle, sobre: [p.ropa, p.ropaSombra] },
      { d: FLORES.map(([x, y]) => caja(x - 2, y - 2, 4, 4)).join(''), c: '#e0b23f', sobre: [p.detalle] },
    ],
  },
  cazadora: {
    nombre: 'Cazadora',
    manga: 'larga',
    formas: (p, m) => [
      ...base(p, m),
      { d: 'M84 168L94 294L106 294L116 168Q100 186 84 168Z', c: p.camiseta },
      escote(p.camisetaSombra, 3),
      ...par({ d: 'M88 190L94 292', c: '#cfd6d3', g: 2.4 }),
      ...par({ d: 'M80 158L62 176L80 184L74 192L90 214L88 178Z', c: p.ropaClara }),
      ...par({ d: 'M64 262L80 254', c: p.ropaOscura, g: 3 }),
    ],
  },
  tirantes: { nombre: 'Tirantes', manga: 'nada', formas: (p, m) => [...alAire(p, m), bajo(p, m)] },
  vestido: {
    nombre: 'Vestido',
    manga: 'nada',
    sinPantalon: true,
    formas: (p, m) => [
      ...falda(m, 0.5, p.ropa, p.ropaSombra),
      ...alAire(p, m),
      { d: `M${100 - m.cintura} 252L${100 + m.cintura} 252`, c: p.ropaOscura, g: 4, sobre: [p.ropa, p.ropaSombra] },
    ],
  },
  peto: {
    nombre: 'Peto',
    manga: 'corta',
    peto: true,
    formas: (p, m) => [
      { d: tronco(m), c: p.camiseta },
      { d: sombraTronco(m), c: p.camisetaSombra, sobre: [p.camiseta] },
      escote(p.camisetaSombra, 4),
      ...par({ d: 'M68 171L80 167L82 212L70 212Z', c: p.ropa }),
      { d: `M68 210L132 210L134 246L${100 + m.cintura} 254L${100 + m.cadera} 296L${100 - m.cadera} 296L${100 - m.cintura} 254L66 246Z`, c: p.ropa },
      { d: sombraTronco(m), c: p.ropaSombra, sobre: [p.ropa] },
      { d: 'M69 211L131 211', c: p.ropaClara, g: 2.4 },
      { d: 'M84 224L116 224L116 246L84 246Z', c: p.ropaOscura, g: 2.4 },
      ...par({ d: ovalo(76, 213, 4), c: '#dba63f' }),
    ],
  },
}

/* ---------- Dibujo en el pecho y tatuajes ---------- */

const CORAZON = ['............', '..##....##..', '.####..####.', '############', '############', '############', '.##########.', '..########..', '...######...', '....####....', '.....##.....', '............']
const CALAVERA = ['..########..', '.##########.', '############', '##..####..##', '##..####..##', '############', '.####..####.', '..########..', '..#.#..#.#..', '..#.#..#.#..', '............', '............']
const RAYO = ['......####..', '.....####...', '....####....', '...####.....', '..########..', '.....####...', '....####....', '....###.....', '...###......', '...##.......', '..##........', '............']
const JAULA = ['.....#......', '...#####....', '..#.#.#.#...', '.#..#.#..#..', '.#..#.#..#..', '.#########..', '.#..#.#..#..', '.#..#.#..#..', '.#########..', '..#######...', '............', '............']
// Con sus propios colores, y un poco más alta que los demás
const GUITARRA = ['.........mm', '........mmm', '........cm.', '.......cc..', '......cc...', '.r...cc.r..', 'rrr.cc.rr..', 'rrrccrrr...', '.rrnnrr....', '.brccrrr...', 'brrnnrrr...', 'brrrrrr....', '.bbbrr.....']
const COLOR_GUITARRA = { r: '#d8302f', b: '#9c1f26', c: '#ecdcb8', m: '#c98f4a', n: '#17191d' }
const dibujoDe = (nombre, filas) => ({
  nombre,
  d: filas
    .flatMap((fila, y) => [...fila.matchAll(/#+/g)].map((t) => caja(88 + t.index * 2, 200 + y * 2, t[0].length * 2, 2)))
    .join(''),
})
export const ESTAMPAS = {
  nada: { nombre: 'Lisa' },
  corazon: dibujoDe('Corazón', CORAZON),
  estrella: dibujoDe('Estrella', ICONOS.estrella),
  rayo: dibujoDe('Rayo', RAYO),
  calavera: dibujoDe('Calavera', CALAVERA),
  barco: dibujoDe('Barco', ICONOS.barco),
  guitarra: {
    nombre: 'Guitarra',
    formas: Object.entries(COLOR_GUITARRA).map(([letra, c]) => ({
      c,
      d: GUITARRA.flatMap((fila, y) =>
        [...fila].map((una, x) => (una === letra ? caja(88 + x * 2, 198 + y * 2, 2, 2) : '')),
      ).join(''),
    })),
  },
  jaula: dibujoDe('Jaula', JAULA),
  avion: dibujoDe('Avión', ICONOS.avion),
  cubiertos: dibujoDe('Cubiertos', ICONOS.cubiertos),
  camara: dibujoDe('Cámara', ICONOS.camara),
}

export const TATUAJES = {
  nada: { nombre: 'Sin tatuajes', lados: [] },
  uno: { nombre: 'Un brazo', lados: [1] },
  dos: { nombre: 'Los dos', lados: [-1, 1] },
}

/* ---------- Equipaje y manos ---------- */

// 'detras' se dibuja antes que el cuerpo.
export const EQUIPAJES = {
  nada: { nombre: 'Nada', formas: () => [] },
  mochila: {
    nombre: 'Mochila',
    detras: (p, { hombro: h }) => [
      { d: 'M84 158C84 146 116 146 116 158', c: p.equipajeOscuro, g: 5 },
      { d: `M${100 - h - 4} 270L${100 - h - 6} 190Q${100 - h - 4} 156 ${100 - h + 22} 156L${100 + h - 22} 156Q${100 + h + 4} 156 ${100 + h + 6} 190L${100 + h + 4} 270Z`, c: p.equipaje },
      { d: `M${100 - h - 4} 270L${100 - h - 6} 190Q${100 - h - 4} 156 ${100 - h + 18} 156Q${100 - h + 8} 170 ${100 - h + 8} 270Z`, c: p.equipajeSombra },
    ],
    formas: (p) => [
      ...par({ d: 'M62 172L76 167C82 188 82 216 76 248L62 248C68 216 68 190 62 172Z', c: p.equipaje }),
      ...par({ d: 'M76 167C82 188 82 216 76 248', c: p.equipajeSombra, g: 3.4 }),
      ...par({ d: 'M65 212L81 212', c: p.equipajeOscuro, g: 4.4 }),
    ],
  },
  bandolera: {
    nombre: 'Bandolera',
    formas: (p, { cadera: k }) => [
      { d: `M68 168L${100 + k - 4} 270`, c: p.equipaje, g: 9 },
      { d: `M66 172L${100 + k - 8} 272`, c: p.equipajeOscuro, g: 2.4 },
      { d: `M${100 + k - 26} 262L${100 + k + 12} 262L${100 + k + 9} 294L${100 + k - 23} 294Z`, c: p.equipaje },
      { d: `M${100 + k - 25} 264L${100 + k + 11} 264L${100 + k + 6} 278L${100 + k - 20} 278Z`, c: p.equipajeSombra },
    ],
  },
  rinonera: {
    nombre: 'Riñonera',
    formas: (p, { cintura: c, cadera: k }) => {
      const x = (c + k) / 2
      return [
        { d: `M${100 - x} 270L${100 + x} 270`, c: p.equipajeOscuro, g: 6 },
        { d: 'M74 262L126 262L122 286Q100 294 78 286Z', c: p.equipaje },
        { d: 'M78 270L122 270', c: p.equipajeOscuro, g: 2.4 },
      ]
    },
  },
  camara: {
    nombre: 'Cámara',
    formas: (p) => [
      ...par({ d: 'M72 168C74 186 78 206 82 224', c: p.equipaje, g: 5 }),
      { d: 'M88 222V216H112V222Z', c: '#2f4644' },
      { d: 'M72 222H128V252H72Z', c: '#2f4644' },
      { d: 'M72 222H128V228H72Z', c: '#9fb0aa' },
      { d: ovalo(100, 238, 13), c: '#16211f' },
      { d: ovalo(100, 238, 9), c: '#4c7d74' },
      { d: ovalo(97, 235, 3), c: '#c6e2d1' },
      { d: caja(116, 232, 6, 4), c: '#dba63f' },
    ],
  },
  flotador: {
    nombre: 'Flotador',
    formas: (p, m) => {
      const r = Math.max(m.cintura, m.cadera) + 16
      const ancho = 26
      return [
        { d: `M${100 - r} 272Q100 298 ${100 + r} 272`, c: p.equipajeOscuro, g: ancho + 4 },
        { d: `M${100 - r} 271Q100 297 ${100 + r} 271`, c: p.equipaje, g: ancho },
        { d: [-0.95, -0.4, 0.2, 0.75].map((t) => caja(100 + t * r - 8, 250, 16, 60)).join(''), c: CREMA, sobre: [p.equipaje] },
        { d: `M${100 - r + 4} 264Q100 288 ${100 + r - 4} 264`, c: '#ffffff', g: 2.4 },
      ]
    },
  },
}

// Lo que lleva en la mano derecha; (x, y) es la mano.
export const MANOS = {
  nada: { nombre: 'Nada', formas: () => [] },
  maleta: {
    nombre: 'Maleta',
    formas: (p, x, y, m) => {
      const arriba = m.pies - 82
      return [
        { d: `M${x - 2} ${arriba}L${x - 2} ${y + 4}L${x + 16} ${y + 4}L${x + 16} ${arriba}`, c: '#5a6561', g: 3 },
        { d: `M${x - 12} ${arriba}L${x + 28} ${arriba}L${x + 28} ${m.pies - 6}L${x - 12} ${m.pies - 6}Z`, c: p.equipaje },
        { d: `M${x} ${arriba + 6}L${x} ${m.pies - 12}M${x + 9} ${arriba + 6}L${x + 9} ${m.pies - 12}M${x + 18} ${arriba + 6}L${x + 18} ${m.pies - 12}`, c: p.equipajeOscuro, g: 2.4 },
        { d: `${caja(x - 9, m.pies - 6, 8, 6)}${caja(x + 17, m.pies - 6, 8, 6)}`, c: OSCURO },
      ]
    },
  },
  jarra: {
    nombre: 'Caña',
    levanta: true,
    formas: (p, x, y) => [
      { d: `M${x + 11} ${y - 14}L${x + 19} ${y - 14}L${x + 19} ${y + 4}L${x + 11} ${y + 4}`, c: '#cfe0dc', g: 3 },
      { d: caja(x - 11, y - 22, 22, 32), c: '#e3a62f' },
      { d: `M${x - 5} ${y - 12}L${x - 5} ${y + 4}`, c: '#f6d27a', g: 3 },
      { d: `${ovalo(x - 7, y - 24, 6)}${ovalo(x + 1, y - 27, 7)}${ovalo(x + 8, y - 23, 5)}`, c: '#ffffff' },
    ],
  },
  helado: {
    nombre: 'Helado',
    levanta: true,
    formas: (p, x, y) => [
      { d: `M${x - 9} ${y - 14}L${x + 9} ${y - 14}L${x} ${y + 10}Z`, c: '#d29a55' },
      { d: ovalo(x, y - 20, 11, 10), c: '#e79ab4' },
      { d: ovalo(x + 1, y - 34, 9), c: '#f4efd9' },
      { d: ovalo(x + 3, y - 44, 3), c: '#c23f3f' },
    ],
  },
  movil: {
    nombre: 'Móvil',
    levanta: true,
    formas: (p, x, y) => [
      { d: caja(x - 9, y - 32, 18, 36), c: OSCURO },
      { d: caja(x - 7, y - 28, 14, 26), c: '#a9d6c4' },
      { d: caja(x - 5, y - 24, 10, 4), c: '#1f6b57' },
    ],
  },
  bocata: {
    nombre: 'Bocata',
    levanta: true,
    formas: (p, x, y) => [
      { d: `M${x - 20} ${y - 6}L${x + 22} ${y - 14}`, c: '#a9702f', g: 20 },
      { d: `M${x - 20} ${y - 8}L${x + 22} ${y - 16}`, c: '#d29a55', g: 13 },
      { d: `M${x - 22} ${y - 2}L${x + 24} ${y - 10}`, c: '#7fa04a', g: 3 },
      { d: `M${x - 22} ${y + 1}L${x + 24} ${y - 7}`, c: '#c23f3f', g: 2.6 },
    ],
  },
}
