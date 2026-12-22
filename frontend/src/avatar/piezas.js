// El personaje por piezas: qué se puede elegir y cómo se dibuja.
// Cada pieza es una capa de filas de 12 letras: cada letra es un color y el punto,
// transparente. Se apilan y sale el personaje entero. Para añadir un peinado o una
// prenda basta con una entrada más en su lista (el servidor no las conoce una a una).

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

// k contorno · s piel · b boca · t parte de arriba
const CUERPO = {
  y: 0,
  filas: [
    '...kkkkkk...',
    '..kssssssk..',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssssssssk.',
    '.kssksskssk.', // ojos
    '.kssssssssk.',
    '.ksssbbsssk.', // boca
    '..kssssssk..',
    '..kksssskk..',
    '.ktttsstttk.', // cuello
    '.kttttttttk.',
    '.skttttttks.', // manos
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
        'khltttttthhk', // cae por los hombros
        'khhttttttlhk',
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
  bigote: { nombre: 'Bigote', capa: { y: 7, filas: ['....hhhh....'] } },
  perilla: { nombre: 'Perilla', capa: { y: 9, filas: ['....hhhh....', '....khhk....'] } },
  barba: { nombre: 'Barba', capa: { y: 7, filas: ['..h......h..', '..hhhkkhhh..', '..khhhhhhk..', '..kkhhhhkk..'] } },
}

// g montura
const GAFAS = {
  ninguna: { nombre: 'Sin gafas' },
  redondas: { nombre: 'Redondas', capa: { y: 5, filas: ['...gg..gg...', '..g..gg..g..', '...gg..gg...'] } },
  cuadradas: { nombre: 'Cuadradas', capa: { y: 5, filas: ['..gggggggg..', '..g..gg..g..', '...gg..gg...'] } },
  sol: { nombre: 'De sol', capa: { y: 5, filas: ['..gggggggg..', '...gggggg...', '....g..g....'] } },
}

// t color · e más oscuro · u detalle · p color de la parte de abajo
const ROPAS = {
  camiseta: { nombre: 'Camiseta' },
  rayas: { nombre: 'De rayas', capa: { y: 11, filas: ['..uuu..uuu..', '............', '...uuuuuu...'] } },
  sudadera: { nombre: 'Sudadera', capa: { y: 10, filas: ['..kessssek..', '....ussu....', '............', '....eeee....'] } },
  camisa: { nombre: 'Camisa', capa: { y: 11, filas: ['...uussuu...', '.....e......', '.....e......'] } },
  tirantes: { nombre: 'Tirantes', capa: { y: 11, filas: ['..sstsstss..', '..s......s..'] } },
  peto: { nombre: 'Peto', capa: { y: 11, filas: ['...p....p...', '...pppppp...', '...pppppp...'] } },
}

// Dos versiones, a y b: son los dos fotogramas de andar.
const ABAJO = {
  pantalon: {
    nombre: 'Pantalón',
    a: ['..kppppppk..', '..kppkkppk..', '..kpk..kpk..', '..kk....kk..'],
    b: ['..kppppppk..', '..kppkkppk..', '.kpk....kpk.', '.kk......kk.'],
  },
  corto: {
    nombre: 'Corto',
    a: ['..kppppppk..', '..kppkkppk..', '..ksk..ksk..', '..kk....kk..'],
    b: ['..kppppppk..', '..kppkkppk..', '.ksk....ksk.', '.kk......kk.'],
  },
  falda: {
    nombre: 'Falda',
    a: ['..kppppppk..', '.kppppppppk.', '.kkskkkkskk.', '..kk....kk..'],
    b: ['..kppppppk..', '.kppppppppk.', '.kskkkkkksk.', '.kk......kk.'],
  },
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
    detras: { y: 10, filas: ['.mm......mm.', 'm..........m', 'm..........m', 'n..........n'] },
    capa: { y: 11, filas: ['...m....m...', '...m....m...'] },
  },
  bandolera: { nombre: 'Bandolera', capa: { y: 11, filas: ['...m........', '....mm......', '......mmm...', '.......mnm..'] } },
  camara: { nombre: 'Cámara', capa: { y: 11, filas: ['...m....m...', '....kkkk....', '....kwwk....'] } },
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

export const ANCHO = 12
const ENCIMA = 3 // filas libres sobre la cabeza (moño, gorro…)
export const ALTO = ENCIMA + 18

// La pieza elegida o, si no existe (de otra versión de la app), la primera.
const elegida = (piezas, id) => (Object.hasOwn(piezas, id ?? '') ? piezas[id] : Object.values(piezas)[0])

// Mezcla dos colores: 0 deja el primero, 1 deja el segundo.
function mezclar(color, otro, cuanto) {
  const canales = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const destino = canales(otro)
  const mezcla = canales(color).map((v, i) => Math.round(v + (destino[i] - v) * cuanto))
  return `#${mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function apilar(capas) {
  const lienzo = Array.from({ length: ALTO }, () => Array(ANCHO).fill('.'))
  for (const capa of capas) {
    capa?.filas.forEach((fila, i) => {
      ;[...fila].forEach((letra, x) => {
        if (letra !== '.') lienzo[ENCIMA + capa.y + i][x] = letra
      })
    })
  }
  return lienzo.map((fila) => fila.join(''))
}

// Devuelve los dos fotogramas (filas de letras) y el color de cada letra.
export function dibujar(guardado) {
  const avatar = { ...AVATAR_INICIAL, ...guardado }
  const abajo = elegida(ABAJO, avatar.abajo)
  const equipaje = elegida(EQUIPAJES, avatar.equipaje)
  const fotograma = (piernas) =>
    apilar([
      equipaje.detras,
      CUERPO,
      { y: 14, filas: piernas },
      elegida(ROPAS, avatar.ropa).capa,
      elegida(BARBAS, avatar.barba).capa,
      elegida(PELOS, avatar.pelo).capa,
      equipaje.capa,
      elegida(GAFAS, avatar.gafas).capa,
      elegida(CABEZAS, avatar.cabeza).capa,
    ])

  const color = (clave) => elegida(COLORES, avatar[clave]).color
  const piel = elegida(PIELES, avatar.piel).color
  const pelo = elegida(COLORES_PELO, avatar.colorPelo).color
  const ropa = color('colorRopa')
  return {
    fotogramas: [fotograma(abajo.a), fotograma(abajo.b)],
    paleta: {
      k: TINTA,
      s: piel,
      b: mezclar(piel, TINTA, 0.6),
      h: pelo,
      l: mezclar(pelo, '#ffffff', 0.2),
      t: ropa,
      e: mezclar(ropa, TINTA, 0.35),
      // El detalle es claro, menos en la ropa blanca, que no se vería.
      u: avatar.colorRopa === 'blanco' ? '#5a9cb8' : mezclar(ropa, '#ffffff', 0.7),
      p: color('colorAbajo'),
      g: color('colorGafas'),
      c: color('colorCabeza'),
      d: mezclar(color('colorCabeza'), TINTA, 0.35),
      m: color('colorEquipaje'),
      n: mezclar(color('colorEquipaje'), TINTA, 0.35),
      w: '#f4f3e4',
    },
  }
}
