// El personaje por piezas: qué se puede elegir y cómo se dibuja.
// Es un retrato en pixel art. Cada pieza es una función que recibe los colores y devuelve
// formas vectoriales (ver lienzo.js); al final se pasa todo junto a píxeles.
// El dibujo mide 200 de ancho, con el centro de la cara en x = 100. Para añadir un peinado
// o una prenda basta con una entrada más en su lista (el servidor no las conoce una a una).

import { contornear, pintar, trazos } from './lienzo.js'

const TINTA = '#12332e'
const OSCURO = '#1f2b2a'
const CREMA = '#f4f3e4'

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

/* ---------- Ayudas para dibujar ---------- */

const canales = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

// Mezcla dos colores: 0 deja el primero, 1 deja el segundo.
function mezclar(color, otro, cuanto) {
  const destino = canales(otro)
  const mezcla = canales(color).map((v, i) => Math.round(v + (destino[i] - v) * cuanto))
  return `#${mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

const ovalo = (x, y, rx, ry = rx) => {
  const [a, b] = [rx * 0.55, ry * 0.55]
  return (
    `M${x - rx} ${y}C${x - rx} ${y - b} ${x - a} ${y - ry} ${x} ${y - ry}C${x + a} ${y - ry} ${x + rx} ${y - b} ${x + rx} ${y}` +
    `C${x + rx} ${y + b} ${x + a} ${y + ry} ${x} ${y + ry}C${x - a} ${y + ry} ${x - rx} ${y + b} ${x - rx} ${y}Z`
  )
}
const caja = (x, y, ancho, alto) => `M${x} ${y}H${x + ancho}V${y + alto}H${x}Z`

// El mismo trazo en el otro lado de la cara. Solo para trazos sin H ni V.
const reflejo = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${200 - x} ${y}`)
const par = (forma) => [forma, { ...forma, d: reflejo(forma.d) }]

/* ---------- Cuerpo ---------- */

const HOMBROS = 'M12 224C14 190 46 176 80 164Q100 186 120 164C154 176 186 190 188 224Z'

const cuello = (p) => [
  { d: 'M84 128L84 172Q100 186 116 172L116 128Z', c: p.pielSombra },
  { d: 'M84 128L84 146C94 154 106 154 116 146L116 128Z', c: p.pielOscura },
]

// Mangas y sombra del lado izquierdo, iguales en toda la ropa.
const pliegues = (p, c = p.ropa) => [
  { d: 'M10 224C12 196 30 184 52 175C42 192 40 206 42 224Z', c: p.ropaSombra, sobre: [c] },
  ...par({ d: 'M46 200L44 224', c: p.ropaOscura, g: 2.6 }),
]

const cara = (p) => [
  { d: ovalo(65, 99, 7, 10), c: p.pielSombra },
  { d: ovalo(135, 99, 7, 10), c: p.piel },
  { d: 'M136 95C139 97 139 102 136 104', c: p.pielSombra, g: 2.4 },
  { d: 'M66 84C66 36 134 36 134 84L134 100C134 127 117 143 100 143C83 143 66 127 66 100Z', c: p.piel },
  { d: 'M66 84C66 64 74 54 86 50C76 70 76 114 96 143C80 141 66 125 66 100Z', c: p.pielMedia },
  { d: 'M100 94C100 101 96 105 102 107', c: p.pielOscura, g: 2.4 },
  { d: 'M88 120Q100 130 112 120', c: p.boca, g: 3 },
]

const ojos = (p, cerrados) =>
  [84, 116].flatMap((x) =>
    cerrados
      ? [{ d: caja(x - 4, 96, 8, 2), c: p.cejaOscura }]
      : [
          { d: caja(x - 4, 90, 8, 2), c: p.cejaOscura },
          { d: caja(x - 6, 94, 12, 4), c: p.blancoOjo },
          { d: caja(x - 4, 92, 8, 8), c: OSCURO },
          { d: caja(x, 92, 2, 2), c: '#ffffff' },
          { d: `${caja(x - 4, 98, 2, 2)}${caja(x + 2, 98, 2, 2)}`, c: p.piel },
        ],
  )
const cejas = (p) => [
  { d: 'M75 84Q83 79 91 82', c: p.ceja, g: 3.6 },
  { d: 'M109 82Q117 79 125 84', c: p.ceja, g: 3.6 },
]

/* ---------- Piezas ---------- */

// Peinados: 'detras' va por detrás del cuerpo y 'delante', encima de la cara.
const RECOGIDO = 'M64 92C56 50 76 36 100 36C124 36 144 50 136 92L133 92C132 74 120 62 100 60C80 62 68 74 67 92Z'
const RAYA = 'M60 100C54 56 76 35 100 35C124 35 146 56 140 100C138 84 131 75 120 69C110 65 103 60 100 53C97 60 90 65 80 69C69 75 62 84 60 100Z'
const FLEQUILLO = 'M60 98C54 56 76 35 104 36C136 38 146 66 140 98C136 82 126 70 110 60C100 74 80 80 68 82C64 86 62 92 60 98Z'

const RIZOS = [
  [62, 92, 9], [138, 90, 9], [60, 78, 11], [140, 76, 11], [62, 62, 12], [138, 60, 12], [72, 48, 13],
  [128, 46, 13], [87, 39, 13], [104, 36, 13], [118, 40, 12], [80, 60, 12], [97, 55, 13], [115, 57, 12],
  [128, 66, 9], [71, 72, 9],
]

const PELOS = {
  corto: {
    nombre: 'Corto',
    delante: (p) => [
      { d: 'M62 94C55 52 72 33 104 34C134 35 146 54 138 94L134 94C134 80 131 73 125 67C108 71 88 69 78 61C71 68 67 80 66 94Z', c: p.pelo },
      { d: 'M78 61C88 69 108 71 125 67C112 66 94 62 88 52C84 54 80 57 78 61Z', c: p.peloSombra },
      { d: 'M92 44C104 41 116 43 125 50M104 53C112 53 120 55 126 60', c: p.peloLuz, g: 2.6 },
    ],
  },
  rapado: {
    nombre: 'Muy corto',
    delante: (p) => [
      { d: 'M64 88C60 52 76 41 100 41C124 41 140 52 136 88L133 88C132 74 127 67 118 65C106 62 94 62 82 65C73 67 68 74 67 88Z', c: p.peloRapado },
      { d: 'M84 48C94 45 106 45 116 48', c: p.pelo, g: 2.4 },
    ],
  },
  punta: {
    nombre: 'De punta',
    delante: (p) => [
      { d: 'M63 92C58 74 58 62 60 48L69 54L71 36L83 44L90 26L101 40L113 25L118 43L131 34L130 52L141 50C143 64 142 78 137 92L133 92C133 78 129 70 123 66L114 74L106 63L96 74L87 62L77 72C70 76 68 82 67 92Z', c: p.pelo },
      { d: 'M77 50L82 60M92 38L95 52M112 38L110 52M126 47L122 58', c: p.peloLuz, g: 2.6 },
    ],
  },
  rizado: {
    nombre: 'Rizado',
    delante: (p) => [
      { d: 'M62 92C54 50 76 36 100 36C124 36 146 50 138 92C136 76 122 66 100 64C78 66 64 76 62 92Z', c: p.pelo },
      ...RIZOS.map(([x, y, r]) => ({ d: ovalo(x, y, r), c: p.pelo })),
      ...RIZOS.filter(([, , r]) => r > 10).flatMap(([x, y]) => [
        { d: `M${x - 6} ${y + 1}C${x - 6} ${y - 5} ${x} ${y - 7} ${x + 4} ${y - 4}`, c: p.peloLuz, g: 2.4 },
        { d: `M${x + 7} ${y + 1}C${x + 6} ${y + 6} ${x + 1} ${y + 8} ${x - 3} ${y + 7}`, c: p.peloSombra, g: 2.4 },
      ]),
    ],
  },
  melena: {
    nombre: 'Media melena',
    detras: (p) => [{ d: 'M100 34C56 32 50 62 51 92C52 112 48 126 52 142C62 152 76 150 84 144L116 144C124 150 138 152 148 142C152 126 148 112 149 92C150 62 144 32 100 34Z', c: p.peloSombra }],
    delante: (p) => [
      { d: FLEQUILLO, c: p.pelo },
      ...par({ d: 'M61 84C54 100 60 122 54 140C58 146 66 146 70 142C68 126 64 110 66 88Z', c: p.pelo }),
      { d: 'M76 56C86 45 102 42 116 47M126 58C132 65 135 73 136 82', c: p.peloLuz, g: 2.6 },
    ],
  },
  largo: {
    nombre: 'Largo',
    detras: (p) => [
      { d: 'M100 32C56 30 48 64 51 96C53 122 38 136 43 166C49 190 72 188 84 174L116 174C128 188 151 190 157 166C162 136 147 122 149 96C152 64 144 30 100 32Z', c: p.peloSombra },
      ...par({ d: 'M54 122C54 138 48 148 52 168M64 146C64 156 62 164 66 174', c: p.peloOscuro, g: 2.4 }),
    ],
    delante: (p) => [
      { d: FLEQUILLO, c: p.pelo },
      ...par({ d: 'M61 84C52 108 62 122 54 138C60 136 66 128 66 112Z', c: p.pelo }),
      { d: 'M76 56C86 45 102 42 116 47M126 58C132 65 135 73 136 82', c: p.peloLuz, g: 2.6 },
    ],
  },
  trenzas: {
    nombre: 'Trenzas',
    detras: (p) => [{ d: 'M100 34C58 32 52 62 54 96C54 116 54 124 58 132L142 132C146 124 146 116 146 96C148 62 142 32 100 34Z', c: p.peloSombra }],
    delante: (p) => [
      { d: RAYA, c: p.pelo },
      { d: 'M100 37L100 52', c: p.peloOscuro, g: 2.2 },
      ...par({ d: 'M74 60C80 50 87 46 93 44', c: p.peloLuz, g: 2.6 }),
      ...[118, 133, 148, 163, 178].flatMap((y) => par({ d: ovalo(57, y, 9 - (y - 118) / 30, 9), c: p.pelo })),
      ...[126, 141, 156, 171].flatMap((y) => par({ d: `M49 ${y - 3}L57 ${y + 1}L65 ${y - 3}`, c: p.peloOscuro, g: 2.2 })),
      ...par({ d: 'M51 186L63 186', c: p.detalle, g: 4.4 }),
      ...par({ d: 'M53 189L61 189L59 202L55 202Z', c: p.pelo }),
    ],
  },
  mono: {
    nombre: 'Moño',
    detras: (p) => [
      { d: ovalo(100, 23, 18, 16), c: p.pelo },
      { d: 'M88 26C90 16 102 12 110 18M94 34C104 34 112 28 113 22', c: p.peloSombra, g: 2.6 },
    ],
    delante: (p) => [
      { d: RECOGIDO, c: p.pelo },
      { d: 'M86 37Q100 42 114 37', c: p.peloOscuro, g: 3 },
      { d: 'M72 74C74 60 82 50 92 45M128 74C126 60 118 50 108 45', c: p.peloSombra, g: 2.4 },
      { d: 'M80 56C85 50 90 47 96 46', c: p.peloLuz, g: 2.6 },
    ],
  },
  monitos: {
    nombre: 'Dos moñitos',
    detras: (p) => [
      ...par({ d: ovalo(66, 38, 16, 15), c: p.pelo }),
      ...par({ d: 'M57 42C56 32 64 27 72 31', c: p.peloSombra, g: 2.6 }),
    ],
    delante: (p) => [
      { d: RAYA, c: p.pelo },
      { d: 'M100 37L100 52', c: p.peloOscuro, g: 2.2 },
      ...par({ d: 'M70 53C74 47 78 44 82 42', c: p.peloOscuro, g: 2.6 }),
      ...par({ d: 'M76 62C82 54 88 50 94 48', c: p.peloLuz, g: 2.6 }),
    ],
  },
  calvo: { nombre: 'Sin pelo', delante: (p) => [{ d: 'M108 54C116 56 122 61 125 68', c: p.pielLuz, g: 3 }] },
}

const BARBAS = {
  ninguna: { nombre: 'Sin barba', formas: () => [] },
  bigote: {
    nombre: 'Bigote',
    formas: (p) => [{ d: 'M80 119C84 111 95 108 100 112C105 108 116 111 120 119C113 121 106 119 100 116C94 119 87 121 80 119Z', c: p.pelo }],
  },
  perilla: {
    nombre: 'Perilla',
    formas: (p) => [
      { d: 'M88 129C95 133 105 133 112 129C115 141 109 149 100 149C91 149 85 141 88 129Z', c: p.pelo },
      { d: 'M95 138L97 145M104 138L103 145', c: p.peloSombra, g: 2.2 },
    ],
  },
  barba: {
    nombre: 'Barba',
    formas: (p) => [
      { d: 'M64 90C62 130 79 152 100 152C121 152 138 130 136 90C132 106 124 113 113 112C106 108 94 108 87 112C76 113 68 106 64 90Z', c: p.pelo },
      { d: 'M66 104C66 130 82 150 98 152C84 144 74 126 74 110Z', c: p.peloSombra },
      { d: 'M88 121Q100 131 112 121Q100 124 88 121Z', c: p.boca },
      { d: 'M112 138C118 134 122 128 124 122', c: p.peloLuz, g: 2.4 },
    ],
  },
}

const PATILLAS = [
  { d: 'M70 94L63 91M130 94L137 91', g: 2.6 },
  { d: 'M96 94Q100 91 104 94', g: 2.6 },
]
const montura = (p, formas) => formas.map((forma) => ({ c: p.gafas, ...forma }))
const LENTE = 'M69 85H97V97C97 107 90 110 84 110C75 110 69 105 69 95Z'
const LENTE_DERECHA = 'M131 85H103V97C103 107 110 110 116 110C125 110 131 105 131 95Z'

const GAFAS = {
  ninguna: { nombre: 'Sin gafas', formas: () => [] },
  redondas: {
    nombre: 'Redondas',
    formas: (p) => montura(p, [...PATILLAS, { d: ovalo(83, 96, 13), g: 2.8 }, { d: ovalo(117, 96, 13), g: 2.8 }]),
  },
  cuadradas: {
    nombre: 'Cuadradas',
    formas: (p) =>
      montura(p, [
        ...PATILLAS,
        { d: 'M71 87H95V106H71ZM105 87H129V106H105Z', g: 2.8 },
        { d: 'M70 86H96M104 86H130', g: 4.4 },
      ]),
  },
  sol: {
    nombre: 'De sol',
    formas: (p) => [
      { d: LENTE + LENTE_DERECHA, c: '#22302f' },
      { d: 'M75 98L83 90M111 98L119 90', c: '#6f8a86', g: 2.8 },
      ...montura(p, [...PATILLAS, { d: LENTE + LENTE_DERECHA, g: 2.8 }]),
    ],
  },
}

const ROPAS = {
  camiseta: {
    nombre: 'Camiseta',
    formas: (p) => [{ d: HOMBROS, c: p.ropa }, ...pliegues(p), { d: 'M79 165C87 182 113 182 121 165', c: p.ropaClara, g: 6 }],
  },
  rayas: {
    nombre: 'De rayas',
    formas: (p) => [
      { d: HOMBROS, c: p.ropa },
      { d: [180, 194, 208, 222].map((y) => caja(10, y, 180, 6)).join(''), c: p.detalle, sobre: [p.ropa] },
      ...pliegues(p),
      { d: 'M79 165C87 182 113 182 121 165', c: p.ropaOscura, g: 5 },
    ],
  },
  sudadera: {
    nombre: 'Sudadera',
    formas: (p) => [
      { d: HOMBROS, c: p.ropa },
      ...pliegues(p),
      { d: 'M62 174C56 160 64 148 80 148L86 160Q100 180 114 160L120 148C136 148 144 160 138 174C126 192 74 192 62 174Z', c: p.ropaSombra },
      { d: 'M80 156C82 176 92 182 100 183C108 182 118 176 120 156', c: p.ropaOscura, g: 4 },
      { d: 'M88 188L87 212M112 188L113 212', c: p.detalle, g: 2.8 },
    ],
  },
  camisa: {
    nombre: 'Camisa',
    formas: (p) => [
      { d: HOMBROS, c: p.ropa },
      ...pliegues(p),
      { d: 'M100 182L100 224', c: p.ropaOscura, g: 2.4 },
      { d: [192, 206, 220].map((y) => caja(102, y, 4, 2)).join(''), c: p.detalle },
      ...par({ d: 'M82 158L68 174L86 194L100 180Z', c: p.ropaClara }),
      ...par({ d: 'M69 175L86 194L99 181', c: p.ropaOscura, g: 2.4 }),
      { d: 'M122 204H144V224M122 204V224', c: p.ropaOscura, g: 2.2 },
    ],
  },
  tirantes: {
    nombre: 'Tirantes',
    formas: (p) => [
      { d: HOMBROS, c: p.piel },
      { d: 'M80 164C86 178 114 178 120 164Q112 172 100 172Q88 172 80 164Z', c: p.pielSombra },
      { d: 'M10 224C12 196 30 184 52 175C42 192 40 206 42 224Z', c: p.pielMedia, sobre: [p.piel] },
      ...par({ d: 'M46 202L44 224', c: p.pielSombra, g: 2.6 }),
      ...par({ d: 'M76 184L92 188', c: p.pielSombra, g: 2.4 }),
      { d: 'M54 224C58 208 62 192 62 171L74 167C76 190 88 202 100 202C112 202 124 190 126 167L138 171C138 192 142 208 146 224Z', c: p.ropa },
      { d: 'M74 168C76 190 88 202 100 202C112 202 124 190 126 168', c: p.ropaOscura, g: 2.4 },
    ],
  },
  peto: {
    nombre: 'Peto',
    formas: (p) => [
      { d: HOMBROS, c: p.camiseta },
      { d: 'M10 224C12 196 30 184 52 175C42 192 40 206 42 224Z', c: p.camisetaSombra, sobre: [p.camiseta] },
      ...par({ d: 'M46 200L44 224', c: p.camisetaSombra, g: 2.6 }),
      { d: 'M79 165C87 182 113 182 121 165', c: p.camisetaSombra, g: 4 },
      ...par({ d: 'M58 172L71 167L82 198L70 198Z', c: p.ropa }),
      { d: 'M64 224V196H136V224Z', c: p.ropa },
      { d: 'M64 197H136', c: p.ropaClara, g: 2.4 },
      { d: 'M84 208H116V224M84 208V224', c: p.ropaOscura, g: 2.4 },
      ...par({ d: ovalo(76, 200, 4), c: '#dba63f' }),
    ],
  },
}

// Los sombreros aplastan el pelo: lo que queda por encima de 'corte' no se pinta.
const CABEZAS = {
  nada: { nombre: 'Nada', formas: () => [] },
  gorro: {
    nombre: 'Gorro',
    corte: 74,
    formas: (p) => [
      { d: ovalo(100, 18, 11), c: p.cabezaClara },
      { d: 'M60 70C56 38 76 25 100 25C124 25 144 38 140 70Z', c: p.cabeza },
      { d: 'M60 70C57 44 70 31 86 27C74 40 72 56 74 70Z', c: p.cabezaSombra },
      { d: 'M88 32L86 60M100 30L100 60M112 32L114 60M126 40L128 60', c: p.cabezaSombra, g: 2.2 },
      { d: 'M57 62C80 56 120 56 143 62L143 78C120 72 80 72 57 78Z', c: p.cabezaClara },
      { d: 'M70 62L70 73M85 60L85 71M100 59L100 71M115 60L115 71M130 62L130 73', c: p.cabeza, g: 2.2 },
    ],
  },
  gorra: {
    nombre: 'Gorra',
    corte: 72,
    formas: (p) => [
      { d: 'M61 74C55 38 76 26 100 26C124 26 145 38 139 74Z', c: p.cabeza },
      { d: 'M61 74C57 46 70 32 86 28C75 42 73 58 75 74Z', c: p.cabezaSombra },
      { d: 'M88 29C83 42 82 54 83 64M112 29C117 42 118 54 117 64', c: p.cabezaSombra, g: 2.2 },
      { d: caja(96, 23, 8, 3), c: p.cabezaOscura },
      { d: 'M90 44H110V56H90Z', c: p.cabezaClara },
      { d: 'M64 68C82 61 118 61 136 68C146 73 150 81 145 85C122 76 78 76 55 85C50 81 54 73 64 68Z', c: p.cabezaSombra },
      { d: 'M63 69C82 62 118 62 137 69', c: p.cabezaOscura, g: 2.4 },
    ],
  },
  cascos: {
    nombre: 'Cascos',
    formas: (p) => [
      { d: 'M58 92C48 12 152 12 142 92', c: p.cabeza, g: 7 },
      { d: 'M66 48C74 36 86 31 100 31', c: p.cabezaClara, g: 2.4 },
      ...par({ d: ovalo(59, 99, 10, 16), c: p.cabeza }),
      ...par({ d: ovalo(65, 99, 5, 14), c: p.cabezaOscura }),
      ...par({ d: 'M54 92L54 106', c: p.cabezaClara, g: 2.4 }),
    ],
  },
  sombrero: {
    nombre: 'Sombrero',
    corte: 70,
    formas: (p) => [
      { d: 'M68 64C64 30 78 20 90 24Q100 28 110 24C122 20 136 30 132 64Z', c: p.cabeza },
      { d: 'M68 64C65 36 74 24 86 23C78 36 78 50 80 64Z', c: p.cabezaSombra },
      { d: 'M66 48C86 54 114 54 134 48L134 62L66 62Z', c: p.cabezaOscura },
      { d: 'M30 70C44 58 76 58 100 58C124 58 156 58 170 70C160 82 130 78 100 78C70 78 40 82 30 70Z', c: p.cabeza },
      { d: 'M34 73C60 80 80 77 100 77C120 77 140 80 166 73', c: p.cabezaSombra, g: 3 },
      { d: 'M62 63C84 60 116 60 138 63', c: p.cabezaClara, g: 2.4 },
    ],
  },
}

// 'detras' se dibuja antes que el cuerpo.
const EQUIPAJES = {
  nada: { nombre: 'Nada', formas: () => [] },
  mochila: {
    nombre: 'Mochila',
    detras: (p) => [
      { d: 'M84 152C84 140 116 140 116 152', c: p.equipajeOscuro, g: 5 },
      { d: 'M30 224C28 172 40 150 70 150H130C160 150 172 172 170 224Z', c: p.equipaje },
      { d: 'M30 224C28 172 40 150 66 150C48 160 44 180 46 224Z', c: p.equipajeSombra },
      { d: 'M46 162C70 156 130 156 154 162', c: p.equipajeOscuro, g: 2.6 },
    ],
    formas: (p) => [
      ...par({ d: 'M54 174L70 168C76 188 76 206 74 224L58 224C60 206 60 190 54 174Z', c: p.equipaje }),
      ...par({ d: 'M70 168C76 188 76 206 74 224', c: p.equipajeSombra, g: 3.4 }),
      ...par({ d: 'M59 203L75 203', c: p.equipajeOscuro, g: 4.4 }),
    ],
  },
  bandolera: {
    nombre: 'Bandolera',
    formas: (p) => [
      { d: 'M64 168L78 163L156 224L136 224Z', c: p.equipaje },
      { d: 'M66 170L138 224', c: p.equipajeOscuro, g: 2.4 },
      { d: 'M100 190L110 197L102 208L91 200Z', c: CREMA },
      { d: 'M100 195L105 198L101 203L97 200Z', c: p.equipajeOscuro },
    ],
  },
  camara: {
    nombre: 'Cámara',
    formas: (p) => [
      ...par({ d: 'M70 167C72 182 76 192 82 202', c: p.equipaje, g: 5 }),
      { d: 'M88 200V194H112V200Z', c: '#2f4644' },
      { d: 'M72 200H128V224H72Z', c: '#2f4644' },
      { d: 'M72 200H128V206H72Z', c: '#9fb0aa' },
      { d: ovalo(100, 213, 13), c: '#16211f' },
      { d: ovalo(100, 213, 9), c: '#4c7d74' },
      { d: ovalo(97, 210, 3), c: '#c6e2d1' },
      { d: caja(116, 208, 6, 4), c: '#dba63f' },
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
    titulo: 'Ropa',
    piezas: { clave: 'ropa', opciones: lista(ROPAS) },
    colores: { clave: 'colorRopa', opciones: lista(COLORES) },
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
  cabeza: 'nada',
  colorCabeza: 'mostaza',
  equipaje: 'mochila',
  colorEquipaje: 'teja',
}

// Deja solo las partes que existen: el servidor rechaza un personaje con alguna de más.
export function completar(guardado) {
  return Object.fromEntries(Object.entries(AVATAR_INICIAL).map(([clave, id]) => [clave, guardado?.[clave] ?? id]))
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

// Lo que se ve del dibujo: 90 x 112 píxeles.
const MARCO = { x: 10, y: 0, ancho: 90, alto: 112, pixel: 2 }
export const ANCHO = MARCO.ancho
export const ALTO = MARCO.alto

// La pieza elegida o, si no existe (de otra versión de la app), la primera.
const elegida = (piezas, id) => (Object.hasOwn(piezas, id ?? '') ? piezas[id] : Object.values(piezas)[0])

// Todos los tonos salen de los colores elegidos.
function tonos(avatar) {
  const color = (clave) => elegida(COLORES, avatar[clave]).color
  const piel = elegida(PIELES, avatar.piel).color
  const pelo = elegida(COLORES_PELO, avatar.colorPelo).color
  const [ropa, cabeza, equipaje] = [color('colorRopa'), color('colorCabeza'), color('colorEquipaje')]
  const claro = (c, cuanto = 0.18) => mezclar(c, '#ffffff', cuanto)
  const oscuro = (c, cuanto) => mezclar(c, TINTA, cuanto)
  const camiseta = avatar.colorRopa === 'blanco' ? '#8cc2a8' : CREMA
  return {
    piel,
    pielLuz: claro(piel, 0.35),
    pielMedia: mezclar(piel, '#8a3f2c', 0.14),
    pielSombra: mezclar(piel, '#8a3f2c', 0.28),
    pielOscura: mezclar(piel, '#33130f', 0.38),
    blancoOjo: mezclar('#ffffff', piel, 0.18),
    boca: mezclar(piel, '#8a2430', 0.68),
    pelo,
    peloLuz: claro(pelo, 0.24),
    peloSombra: oscuro(pelo, 0.28),
    peloOscuro: oscuro(pelo, 0.5),
    peloRapado: mezclar(pelo, piel, 0.28),
    ceja: mezclar(oscuro(pelo, 0.3), piel, 0.12),
    cejaOscura: mezclar(OSCURO, piel, 0.15),
    ropa,
    ropaClara: claro(ropa, 0.22),
    ropaSombra: oscuro(ropa, 0.2),
    ropaOscura: oscuro(ropa, 0.4),
    camiseta,
    camisetaSombra: oscuro(camiseta, 0.2),
    // El detalle es claro, menos en la ropa blanca, que no se vería.
    detalle: avatar.colorRopa === 'blanco' ? '#5a9cb8' : claro(ropa, 0.72),
    gafas: color('colorGafas'),
    cabeza,
    cabezaClara: claro(cabeza),
    cabezaSombra: oscuro(cabeza, 0.2),
    cabezaOscura: oscuro(cabeza, 0.42),
    equipaje,
    equipajeSombra: oscuro(equipaje, 0.22),
    equipajeOscuro: oscuro(equipaje, 0.45),
  }
}

// Baja un trazo unas unidades: sirve para la sombra del pelo sobre la frente.
const bajar = (d, cuanto) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${Number(y) + cuanto}`)

// Devuelve el retrato y, aparte, los párpados para el parpadeo (solo si se piden).
// Cada uno es una lista de [color, trazo SVG].
export function dibujar(guardado, conParpados = false) {
  const avatar = completar(guardado)
  const p = tonos(avatar)
  const pelo = elegida(PELOS, avatar.pelo)
  const cabeza = elegida(CABEZAS, avatar.cabeza)
  const equipaje = elegida(EQUIPAJES, avatar.equipaje)
  const cortar = (formas) => formas.map((forma) => ({ ...forma, desde: cabeza.corte }))
  const peloDelante = cortar(pelo.delante(p))
  const sombrero = cabeza.formas(p)
  const sombras = [avatar.pelo === 'calvo' ? null : peloDelante[0], cabeza.corte ? sombrero.at(-2) : null]
    .filter(Boolean)
    .map((forma) => ({ ...forma, d: bajar(forma.d, 5), c: p.pielSombra, sobre: [p.piel, p.pielMedia] }))

  const retrato = (cerrados) =>
    contornear(
      pintar(
        [
          ...(equipaje.detras?.(p) ?? []),
          ...cortar(pelo.detras?.(p) ?? []),
          ...cuello(p),
          ...elegida(ROPAS, avatar.ropa).formas(p),
          ...equipaje.formas(p),
          ...cara(p),
          ...sombras,
          ...elegida(BARBAS, avatar.barba).formas(p),
          ...ojos(p, cerrados),
          ...cejas(p),
          ...peloDelante,
          ...elegida(GAFAS, avatar.gafas).formas(p),
          ...sombrero,
        ],
        MARCO,
      ),
      TINTA,
    )
  const abierto = retrato(false)
  if (!conParpados) return { retrato: trazos(abierto), parpados: [] }
  const cerrado = retrato(true).map((fila, y) => fila.map((color, x) => (color === abierto[y][x] ? null : color)))
  return { retrato: trazos(abierto), parpados: trazos(cerrado) }
}
