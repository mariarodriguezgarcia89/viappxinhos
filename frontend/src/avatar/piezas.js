// El personaje por piezas: qué se puede elegir y cómo se dibuja.
// Cada pieza es una capa de filas de 12 letras: cada letra es un color y el punto,
// transparente. Al dibujar, cada capa se amplía x3 redondeando las esquinas y se le
// añaden detalles finos ('fino', ya en la rejilla grande de 36 x 63), contorno y sombras.
// Para añadir un peinado o una prenda basta con una entrada más en su lista (el
// servidor no las conoce una a una).

const TINTA = '#12332e'

/* ---------- Colores ---------- */

const PIELES = {
  porcelana: { nombre: 'Porcelana', color: '#f6d6bd' },
  clara: { nombre: 'Clara', color: '#e8b48c' },
  dorada: { nombre: 'Dorada', color: '#d59c6b' },
  canela: { nombre: 'Canela', color: '#bd8259' },
  morena: { nombre: 'Morena', color: '#965f3e' },
  oscura: { nombre: 'Oscura', color: '#6b4230' },
}

const COLORES_PELO = {
  negro: { nombre: 'Negro', color: '#33403f' },
  castano: { nombre: 'Castaño', color: '#5f4331' },
  miel: { nombre: 'Miel', color: '#98693b' },
  rubio: { nombre: 'Rubio', color: '#dcb765' },
  pelirrojo: { nombre: 'Pelirrojo', color: '#a65236' },
  gris: { nombre: 'Gris', color: '#9aa39e' },
  blanco: { nombre: 'Blanco', color: '#dfe3da' },
  azul: { nombre: 'Azul', color: '#3f7396' },
  verde: { nombre: 'Verde', color: '#3f8a70' },
  morado: { nombre: 'Morado', color: '#75598f' },
}

const COLORES = {
  blanco: { nombre: 'Blanco', color: '#f4f3e4' },
  negro: { nombre: 'Negro', color: '#3a4a4a' },
  gris: { nombre: 'Gris', color: '#8f9b96' },
  arena: { nombre: 'Arena', color: '#d9c195' },
  marron: { nombre: 'Marrón', color: '#7d5a3f' },
  verde: { nombre: 'Verde', color: '#2f7a64' },
  oliva: { nombre: 'Oliva', color: '#7f8f4a' },
  azul: { nombre: 'Azul', color: '#5a9cb8' },
  vaquero: { nombre: 'Vaquero', color: '#47637f' },
  mostaza: { nombre: 'Mostaza', color: '#dba63f' },
  teja: { nombre: 'Teja', color: '#bf6a45' },
  granate: { nombre: 'Granate', color: '#8a3f46' },
}

/* ---------- Cuerpo ---------- */

// Las piezas con 'fino' van en la rejilla grande: [x, y, ancho, alto, letra].
// Repite lo mismo en el lado derecho (la rejilla tiene 36 columnas).
const espejo = (lista) => lista.flatMap(([x, y, an, al, l]) => [
  [x, y, an, al, l],
  [36 - x - an, y, an, al, l],
])

// s piel · q piel en sombra · t parte de arriba · e costuras
const TRONCO = {
  fino: [
    [14, 38, 8, 5, 'q'],
    [12, 41, 12, 1, 't'],
    [10, 42, 16, 1, 't'],
    [9, 43, 18, 12, 't'],
    ...espejo([
      [6, 43, 3, 1, 't'],
      [5, 44, 4, 6, 't'],
      [5, 50, 4, 4, 's'],
      [9, 45, 1, 8, 'e'],
    ]),
    [15, 41, 6, 1, 'q'],
    [16, 42, 4, 1, 'q'],
  ],
}

// k contorno
const CABEZA = {
  y: 0,
  filas: [
    '...kkkkkk...',
    '..kssssssk..',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '..kssssssk..',
  ],
}
/* ---------- Piezas ---------- */

// h pelo · l reflejos
const PELOS = {
  corto: {
    nombre: 'Corto',
    capa: { y: 0, filas: ['...kkkkkk...', '..khhhhhhk..', '.khhllhhhhk.', '.khhhhhhhhk.', '.khh....hhk.', '.kh......hk.'] },
  },
  rapado: {
    nombre: 'Muy corto',
    capa: { y: 0, filas: ['...kkkkkk...', '..khhhhhhk..', '.khhhhhhhhk.', '.kh......hk.'] },
  },
  punta: {
    nombre: 'De punta',
    capa: {
      y: -1,
      filas: ['...k..k.k...', '..khkkhkhk..', '..khhhhhhk..', '.khhlhhlhhk.', '.khhhhhhhhk.', '.kh.h..h.hk.'],
    },
  },
  rizado: {
    nombre: 'Rizado',
    capa: {
      y: -1,
      filas: [
        '...kkkkkk...',
        '.kkhhhhhhkk.',
        'khhlhhhlhhhk',
        'khhhhlhhhhhk',
        'khlhhhhhhlhk',
        'khhh....hhhk',
        'khh......hhk',
        'khh......hhk',
        '.kh......hk.',
      ],
    },
  },
  melena: {
    nombre: 'Media melena',
    capa: {
      y: 0,
      filas: [
        '...kkkkkk...',
        '..khhllhhk..',
        '.khlhhhhlhk.',
        '.khhhhhhhhk.',
        '.khhhhh..hk.',
        '.khhh....hk.',
        '.kh......hk.',
        '.kl......hk.',
        '.kh......lk.',
        '.khk....khk.',
        '.kkk....kkk.',
      ],
    },
  },
  largo: {
    nombre: 'Largo',
    capa: {
      y: 0,
      filas: [
        '...kkkkkk...',
        '..khhllhhk..',
        '.khlhhhhlhk.',
        '.khhhhhhhhk.',
        '.khh.hh.hhk.',
        '.kh......hk.',
        '.kh......lk.',
        '.kl......hk.',
        '.kh......hk.',
        '.khk....klk.',
        'khl......hhk', // cae por los hombros
        'khh......lhk',
        '.kh......hk.',
      ],
    },
  },
  trenzas: {
    nombre: 'Trenzas',
    capa: {
      y: 0,
      filas: [
        '...kkkkkk...',
        '..khhllhhk..',
        '.khlhllhlhk.',
        '.khhh..hhhk.',
        '.khh....hhk.',
        '.kh......hk.',
        '.kh......hk.',
        '.kh......hk.',
        '.kl......lk.',
        '.khk....khk.',
        '.kl......lk.',
        '.kh......hk.',
        '.kk......kk.',
      ],
    },
  },
  mono: {
    nombre: 'Moño',
    capa: {
      y: -3,
      filas: [
        '....kkkk....',
        '...khhhhk...',
        '...khlhhk...',
        '...kkkkkk...',
        '..khhllhhk..',
        '.khhhhhhhhk.',
        '.khhhhhhhhk.',
        '.khh....hhk.',
        '.kh......hk.',
      ],
    },
  },
  monitos: {
    nombre: 'Dos moñitos',
    capa: {
      y: -2,
      filas: [
        '..kk....kk..',
        '.khhk..khhk.',
        '.khhkkkkhhk.',
        '..khhhhhhk..',
        '.khhllhhhhk.',
        '.khhhhhhhhk.',
        '.khh....hhk.',
        '.kh......hk.',
      ],
    },
  },
  calvo: { nombre: 'Sin pelo' },
}

const BARBAS = {
  ninguna: { nombre: 'Sin barba' },
  bigote: { nombre: 'Bigote', capa: { fino: [[14, 31, 8, 1, 'h'], [13, 32, 10, 1, 'h'], [12, 33, 3, 1, 'h'], [21, 33, 3, 1, 'h']] } },
  perilla: { nombre: 'Perilla', capa: { y: 9, filas: ['....hhhh....', '....khhk....'] } },
  barba: { nombre: 'Barba', capa: { y: 7, filas: ['..h......h..', '..hhhhhhhh..', '..khhhhhhk..', '..kkhhhhkk..'], fino: [[15, 33, 6, 1, 'b'], [16, 34, 4, 1, 'b']] } },
}

// Detalles finos: [x, y, ancho, alto, letra] en la rejilla grande.
// g montura · w brillo · o casi negro
const PATILLAS = [
  [6, 27, 3, 1, 'g'],
  [27, 27, 3, 1, 'g'],
]
const GAFAS = {
  ninguna: { nombre: 'Sin gafas' },
  redondas: {
    nombre: 'Redondas',
    fino: [
      ...PATILLAS,
      ...[9, 19].flatMap((x) => [
        [x + 2, 23, 4, 1, 'g'],
        [x + 1, 24, 1, 1, 'g'],
        [x + 6, 24, 1, 1, 'g'],
        [x, 25, 1, 5, 'g'],
        [x + 7, 25, 1, 5, 'g'],
        [x + 1, 30, 1, 1, 'g'],
        [x + 6, 30, 1, 1, 'g'],
        [x + 2, 31, 4, 1, 'g'],
        [x + 5, 25, 1, 1, 'w'],
      ]),
      [17, 26, 2, 1, 'g'],
    ],
  },
  cuadradas: {
    nombre: 'Cuadradas',
    fino: [
      ...PATILLAS,
      ...[9, 19].flatMap((x) => [
        [x, 23, 8, 2, 'g'],
        [x, 25, 1, 5, 'g'],
        [x + 7, 25, 1, 5, 'g'],
        [x + 1, 30, 6, 1, 'g'],
        [x + 5, 25, 1, 1, 'w'],
      ]),
      [17, 24, 2, 1, 'g'],
    ],
  },
  sol: {
    nombre: 'De sol',
    fino: [
      ...PATILLAS,
      [9, 23, 18, 2, 'g'],
      ...[9, 19].flatMap((x) => [
        [x, 25, 8, 4, 'g'],
        [x + 1, 29, 6, 2, 'g'],
        [x + 1, 25, 6, 4, 'o'],
        [x + 2, 29, 4, 1, 'o'],
        [x + 2, 25, 1, 2, 'w'],
        [x + 3, 25, 1, 1, 'w'],
      ]),
    ],
  },
}

// t color · e más oscuro · u detalle · p color de la parte de abajo
const ROPAS = {
  camiseta: { nombre: 'Camiseta' },
  rayas: {
    nombre: 'De rayas',
    fino: [44, 48, 52].flatMap((y) => [
      [10, y, 16, 2, 'u'],
      ...(y < 50 ? espejo([[5, y, 4, 2, 'u']]) : []),
    ]),
  },
  sudadera: {
    nombre: 'Sudadera',
    fino: [
      ...espejo([
        [10, 40, 4, 3, 'e'],
        [12, 43, 4, 1, 'e'],
        [15, 44, 1, 4, 'u'],
        [5, 49, 4, 1, 'e'],
        [12, 50, 1, 4, 'e'],
      ]),
      [13, 49, 10, 1, 'e'],
      [10, 54, 16, 1, 'e'],
    ],
  },
  camisa: {
    nombre: 'Camisa',
    fino: [
      ...espejo([
        [11, 41, 4, 2, 'u'],
        [13, 43, 3, 1, 'u'],
        [5, 49, 4, 1, 'u'],
      ]),
      [17, 44, 1, 11, 'e'],
      ...[45, 48, 51].map((y) => [18, y, 1, 1, 'u']),
      [21, 46, 3, 1, 'e'],
    ],
  },
  tirantes: {
    nombre: 'Tirantes',
    fino: [
      [12, 41, 12, 1, 's'],
      [10, 42, 16, 1, 's'],
      [9, 43, 18, 2, 's'],
      [15, 45, 6, 2, 's'],
      ...espejo([
        [6, 43, 3, 1, 's'],
        [5, 44, 4, 6, 's'],
        [9, 45, 1, 8, 'q'],
        [12, 41, 2, 4, 't'],
      ]),
      [15, 41, 6, 1, 'q'],
    ],
  },
  peto: {
    nombre: 'Peto',
    fino: [
      [12, 46, 12, 9, 'p'],
      ...espejo([
        [12, 41, 2, 5, 'p'],
        [12, 46, 2, 1, 'w'],
      ]),
      [15, 49, 6, 1, 'r'],
      [15, 50, 1, 3, 'r'],
      [20, 50, 1, 3, 'r'],
      [15, 53, 6, 1, 'r'],
    ],
  },
}

// Dos versiones, a y b: son los dos fotogramas de andar (en b se separan los pies).
// p color · r más oscuro · z zapatos
const piernas = (abre, tela) =>
  espejo([
    [10, 54, 8, 2, 'p'],
    [10 - abre / 2, 55, 7, 2, 'p'],
    [10 - abre, 57, 7, 3, tela],
    [8 - abre, 60, 9, 3, 'z'],
    [9 - abre, 62, 7, 1, 'z'],
  ])
const cintura = [
  [10, 54, 16, 1, 'r'],
  [17, 56, 2, 1, 'r'],
]
const falda = [
  [10, 53, 16, 2, 'p'],
  [9, 55, 18, 2, 'p'],
  [8, 57, 20, 2, 'p'],
  [10, 54, 16, 1, 'r'],
  ...[12, 17, 22].map((x) => [x, 56, 1, 3, 'r']),
]
const ABAJO = {
  pantalon: { nombre: 'Pantalón', a: [...piernas(0, 'p'), ...cintura], b: [...piernas(2, 'p'), ...cintura] },
  corto: { nombre: 'Corto', a: [...piernas(0, 's'), ...cintura], b: [...piernas(2, 's'), ...cintura] },
  falda: { nombre: 'Falda', a: [...piernas(0, 's'), ...falda], b: [...piernas(2, 's'), ...falda] },
}
// c color · d más oscuro · w blanco
const CABEZAS = {
  nada: { nombre: 'Nada' },
  gorro: {
    nombre: 'Gorro',
    capa: { y: -2, filas: ['.....ww.....', '...kkkkkk...', '..kcccccck..', '.kcccccccck.', '.kcccccccck.', '.kddddddddk.'] },
  },
  gorra: {
    nombre: 'Gorra',
    capa: { y: -1, filas: ['...kkkkkk...', '..kcccccck..', '.kcccccccck.', '.kcccccccck.', 'kddddddddddk', '.kkkkkkkkkk.'] },
  },
  cascos: {
    nombre: 'Cascos',
    capa: {
      y: -1,
      filas: [
        '...cccccc...',
        '..c......c..',
        '.c........c.',
        '.c........c.',
        '.c........c.',
        'cd........dc',
        'cd........dc',
        'cd........dc',
        'cd........dc',
      ],
    },
  },
  sombrero: {
    nombre: 'Sombrero',
    capa: { y: -2, filas: ['...kkkkkk...', '..kcccccck..', '..kcccccck..', '..kddddddk..', 'kkcccccccckk', 'kcccccccccck', '.kkkkkkkkkk.'] },
  },
}

// m color · n más oscuro. "detras" se dibuja antes que el cuerpo.
const EQUIPAJES = {
  nada: { nombre: 'Nada' },
  mochila: {
    nombre: 'Mochila',
    detras: {
      fino: [
        [6, 36, 24, 2, 'm'],
        [4, 38, 28, 3, 'm'],
        [2, 41, 32, 11, 'm'],
        [3, 52, 30, 1, 'n'],
        ...espejo([
          [4, 43, 1, 10, 'n'],
          [2, 47, 2, 1, 'n'],
        ]),
      ],
    },
    fino: espejo([
      [11, 42, 3, 9, 'm'],
      [13, 43, 1, 8, 'n'],
      [11, 47, 3, 1, 'n'],
    ]),
  },
  bandolera: {
    nombre: 'Bandolera',
    fino: [
      ...Array.from({ length: 12 }, (_, i) => [11 + i, 42 + Math.floor(i * 0.7), 3, 1, 'm']),
      [20, 49, 10, 7, 'm'],
      [20, 49, 10, 3, 'n'],
      [24, 51, 2, 2, 'w'],
    ],
  },
  camara: {
    nombre: 'Cámara',
    fino: [
      ...espejo([
        [12, 42, 1, 3, 'm'],
        [13, 45, 1, 2, 'm'],
      ]),
      [15, 45, 4, 1, 'z'],
      [13, 46, 10, 7, 'z'],
      [16, 47, 4, 5, 'w'],
      [15, 48, 6, 3, 'w'],
      [16, 48, 4, 3, 'o'],
      [17, 48, 1, 1, 'w'],
    ],
  },
}
/* ---------- Lo que se puede elegir ---------- */

const lista = (piezas) => Object.entries(piezas).map(([id, pieza]) => ({ id, ...pieza }))

// "sin" es la pieza con la que el color no pinta nada (sin gafas, por ejemplo).
export const PARTES = [
  { titulo: 'Piel', colores: { clave: 'piel', opciones: lista(PIELES) } },
  {
    titulo: 'Pelo',
    piezas: { clave: 'pelo', opciones: lista(PELOS) },
    colores: { clave: 'colorPelo', opciones: lista(COLORES_PELO) },
  },
  { titulo: 'Barba', piezas: { clave: 'barba', opciones: lista(BARBAS) } },
  {
    titulo: 'Gafas',
    piezas: { clave: 'gafas', opciones: lista(GAFAS) },
    colores: { clave: 'colorGafas', opciones: lista(COLORES), sin: 'ninguna' },
  },
  {
    titulo: 'Arriba',
    piezas: { clave: 'ropa', opciones: lista(ROPAS) },
    colores: { clave: 'colorRopa', opciones: lista(COLORES) },
  },
  {
    titulo: 'Abajo',
    piezas: { clave: 'abajo', opciones: lista(ABAJO) },
    colores: { clave: 'colorAbajo', opciones: lista(COLORES) },
  },
  {
    titulo: 'Cabeza',
    piezas: { clave: 'cabeza', opciones: lista(CABEZAS) },
    colores: { clave: 'colorCabeza', opciones: lista(COLORES), sin: 'nada' },
  },
  {
    titulo: 'Equipaje',
    piezas: { clave: 'equipaje', opciones: lista(EQUIPAJES) },
    colores: { clave: 'colorEquipaje', opciones: lista(COLORES), sin: 'nada' },
  },
]

export const AVATAR_INICIAL = {
  piel: 'clara',
  pelo: 'corto',
  colorPelo: 'castano',
  barba: 'ninguna',
  gafas: 'ninguna',
  colorGafas: 'granate',
  ropa: 'camiseta',
  colorRopa: 'verde',
  abajo: 'pantalon',
  colorAbajo: 'vaquero',
  cabeza: 'nada',
  colorCabeza: 'mostaza',
  equipaje: 'mochila',
  colorEquipaje: 'teja',
}

// Barba, gafas y lo de la cabeza solo salen a veces, para que no vaya siempre todo puesto.
export function avatarAlAzar() {
  const avatar = {}
  for (const { piezas, colores } of PARTES) {
    for (const grupo of [piezas, colores]) {
      if (!grupo) continue
      const primera = ['barba', 'gafas', 'cabeza'].includes(grupo.clave) && Math.random() < 0.6
      const indice = primera ? 0 : Math.floor(Math.random() * grupo.opciones.length)
      avatar[grupo.clave] = grupo.opciones[indice].id
    }
  }
  return avatar
}

/* ---------- Dibujar ---------- */

const COLUMNAS = 12
const ENCIMA = 3 // filas libres sobre la cabeza (moño, gorro…)
const FILAS = ENCIMA + 18
const X = 3 // cada letra se amplía a 3 x 3 píxeles
export const ANCHO = COLUMNAS * X
export const ALTO = FILAS * X

const CARA = [
  // ojos con brillo
  ...[12, 21].flatMap((x) => [
    [x, 26, 3, 4, 'o'],
    [x, 26, 1, 2, 'w'],
  ]),
  // cejas
  [11, 23, 4, 1, 'j'],
  [21, 23, 4, 1, 'j'],
  // nariz y boca
  [17, 30, 2, 1, 'q'],
  [15, 32, 1, 1, 'b'],
  [16, 33, 4, 1, 'b'],
  [20, 32, 1, 1, 'b'],
]

// La pieza elegida o, si no existe (de otra versión de la app), la primera.
const elegida = (piezas, id) => (Object.hasOwn(piezas, id ?? '') ? piezas[id] : Object.values(piezas)[0])

const canales = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

// Mezcla dos colores: 0 deja el primero, 1 deja el segundo.
function mezclar(color, otro, cuanto) {
  const destino = canales(otro)
  const mezcla = canales(color).map((v, i) => Math.round(v + (destino[i] - v) * cuanto))
  return `#${mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

// Algoritmo Scale3x: triplica el dibujo y redondea las diagonales sin inventar colores.
function ampliar(capa) {
  const en = (x, y) => capa.filas[y]?.[x] ?? '.'
  const salida = []
  capa.filas.forEach((fila, y) => {
    for (let x = 0; x < fila.length; x += 1) {
      const [a, b, c] = [en(x - 1, y - 1), en(x, y - 1), en(x + 1, y - 1)]
      const [d, e, f] = [en(x - 1, y), en(x, y), en(x + 1, y)]
      const [g, h, i] = [en(x - 1, y + 1), en(x, y + 1), en(x + 1, y + 1)]
      const no = d === b && d !== h && b !== f
      const ne = b === f && b !== d && f !== h
      const so = h === d && h !== f && d !== b
      const se = f === h && f !== b && h !== d
      const bloque = [
        no ? d : e,
        (no && e !== c) || (ne && e !== a) ? b : e,
        ne ? f : e,
        (so && e !== a) || (no && e !== g) ? d : e,
        e,
        (ne && e !== i) || (se && e !== c) ? f : e,
        so ? d : e,
        (se && e !== g) || (so && e !== i) ? h : e,
        se ? f : e,
      ]
      bloque.forEach((letra, n) => {
        if (letra !== '.') salida.push([x * X + (n % 3), (ENCIMA + capa.y + y) * X + Math.floor(n / 3), letra])
      })
    }
  })
  return salida
}

const VECINOS = [
  [-1, 0],
  [0, -1],
  [1, 0],
  [0, 1],
]

// Apila las capas y devuelve la rejilla grande de letras.
function apilar(capas) {
  const lienzo = Array.from({ length: ALTO }, () => Array(ANCHO).fill('.'))
  const pinta = (x, y, letra) => {
    if (lienzo[y]?.[x] !== undefined) lienzo[y][x] = letra
  }
  for (const capa of capas) {
    if (!capa) continue
    if (capa.filas) ampliar(capa).forEach(([x, y, letra]) => pinta(x, y, letra))
    for (const [x, y, ancho, alto, letra] of capa.fino ?? []) {
      for (let j = 0; j < alto; j += 1) for (let i = 0; i < ancho; i += 1) pinta(x + i, y + j, letra)
    }
  }
  return lienzo
}

// Convierte las letras en colores: contorno de 1 píxel, líneas interiores suaves y sombras.
function colorear(lienzo, paleta) {
  const en = (x, y) => lienzo[y]?.[x] ?? '.'
  const esBorde = (x, y) => en(x, y) !== '.' && VECINOS.some(([dx, dy]) => en(x + dx, y + dy) === '.')
  const relleno = (x, y, radio) => {
    for (let r = 1; r <= radio; r += 1) {
      for (const [dx, dy] of VECINOS) {
        const letra = en(x + dx * r, y + dy * r)
        if (letra !== '.' && letra !== 'k') return letra
      }
    }
    return null
  }
  const TELA = 'shtpcm'
  return lienzo.map((fila, y) =>
    fila.map((letra, x) => {
      if (letra === '.') return null
      if (esBorde(x, y)) return TINTA
      // Los reflejos del pelo son una línea fina, no el cuadrado entero
      let base = letra === 'l' && y % X !== 1 ? 'h' : letra
      let sombra = 0
      if (letra === 'k') {
        // El contorno grueso se reparte: lo de dentro toma el color de al lado.
        base = relleno(x, y, 1)
        if (!base) return mezclar(paleta[relleno(x, y, 3) ?? 'k'], TINTA, 0.4)
      }
      if (TELA.includes(base)) {
        // La luz viene de la izquierda
        if (esBorde(x + 1, y) || esBorde(x + 2, y)) sombra = 0.16
        // Sombra del pelo o del sombrero sobre la cara
        if (base === 's' && ['h', 'l', 'c', 'd'].some((l) => en(x, y - 1) === l || en(x, y - 2) === l)) sombra = 0.16
        // Mechones
        if (base === 'h' && (x * 3 + (y >> 2) * 5) % 7 === 0) sombra += 0.12
      }
      return sombra ? mezclar(paleta[base], TINTA, sombra) : paleta[base]
    }),
  )
}

// Un trazo SVG por color: pocos elementos aunque haya muchos píxeles.
function trazos(colores) {
  const porColor = new Map()
  colores.forEach((fila, y) => {
    for (let x = 0; x < fila.length; ) {
      const color = fila[x]
      let fin = x + 1
      while (fin < fila.length && fila[fin] === color) fin += 1
      if (color) porColor.set(color, `${porColor.get(color) ?? ''}M${x} ${y}h${fin - x}v1h${x - fin}z`)
      x = fin
    }
  })
  return [...porColor]
}

// Devuelve los dos fotogramas de andar, cada uno como lista de [color, trazo SVG].
export function dibujar(guardado) {
  const avatar = { ...AVATAR_INICIAL, ...guardado }
  const abajo = elegida(ABAJO, avatar.abajo)
  const equipaje = elegida(EQUIPAJES, avatar.equipaje)
  const color = (clave) => elegida(COLORES, avatar[clave]).color
  const piel = elegida(PIELES, avatar.piel).color
  const pelo = elegida(COLORES_PELO, avatar.colorPelo).color
  const ropa = color('colorRopa')
  const paleta = {
    k: TINTA,
    s: piel,
    q: mezclar(piel, TINTA, 0.25),
    b: mezclar(piel, '#5a1f1c', 0.65),
    o: '#1b2a29',
    j: mezclar(mezclar(pelo, TINTA, 0.35), piel, 0.15),
    h: pelo,
    l: mezclar(pelo, '#ffffff', 0.2),
    t: ropa,
    e: mezclar(ropa, TINTA, 0.35),
    // El detalle es claro, menos en la ropa blanca, que no se vería.
    u: avatar.colorRopa === 'blanco' ? '#5a9cb8' : mezclar(ropa, '#ffffff', 0.7),
    p: color('colorAbajo'),
    r: mezclar(color('colorAbajo'), TINTA, 0.35),
    z: '#2f4644',
    g: color('colorGafas'),
    c: color('colorCabeza'),
    d: mezclar(color('colorCabeza'), TINTA, 0.35),
    m: color('colorEquipaje'),
    n: mezclar(color('colorEquipaje'), TINTA, 0.35),
    w: '#f4f3e4',
  }
  const fotograma = (piernas) =>
    trazos(
      colorear(
        apilar([
          equipaje.detras,
          TRONCO,
          { fino: piernas },
          elegida(ROPAS, avatar.ropa),
          equipaje,
          CABEZA,
          { fino: CARA },
          elegida(BARBAS, avatar.barba).capa,
          elegida(PELOS, avatar.pelo).capa,
          elegida(GAFAS, avatar.gafas),
          elegida(CABEZAS, avatar.cabeza).capa,
        ]),
        paleta,
      ),
    )
  return [fotograma(abajo.a), fotograma(abajo.b)]
}