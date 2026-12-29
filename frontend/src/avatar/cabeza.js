// La cabeza del personaje: cara, rasgos, pelo, gafas y lo que lleve puesto encima.
// Cada pieza es una función que recibe los colores y devuelve formas vectoriales (ver lienzo.js).
// El dibujo mide 200 de ancho, con el centro de la cara en x = 100.

import { CREMA, OSCURO, caja, ovalo, par } from './formas.js'

/* ---------- Cara ---------- */

// 'baja' es lo que hay que bajar la barba para que llegue a la barbilla.
export const CARAS = {
  ovalada: { nombre: 'Ovalada', d: '134 100C134 127 117 143 100 143C83 143 66 127 66 100Z' },
  redonda: { nombre: 'Redonda', d: '137 106C139 131 122 143 100 143C78 143 61 131 63 106Z' },
  cuadrada: { nombre: 'Cuadrada', d: '136 116C136 134 126 145 114 145L86 145C74 145 64 134 64 116Z' },
  alargada: { nombre: 'Alargada', d: '134 104C134 132 118 152 100 152C82 152 66 132 66 104Z', baja: 6 },
  afilada: { nombre: 'Afilada', d: '134 94C132 118 113 146 100 146C87 146 68 118 66 94Z' },
}

export const cara = (p, forma) => [
  { d: ovalo(65, 99, 7, 10), c: p.pielSombra },
  { d: ovalo(135, 99, 7, 10), c: p.piel },
  { d: 'M136 95C139 97 139 102 136 104', c: p.pielSombra, g: 2.4 },
  { d: `M66 84C66 36 134 36 134 84L${forma.d}`, c: p.piel },
  { d: 'M66 84C66 64 74 54 86 50C76 70 76 114 96 152C80 141 66 125 66 100Z', c: p.pielMedia, sobre: [p.piel] },
]

const iris = (p, x, ancho = 8) => [
  { d: caja(x - ancho / 2, 92, ancho, 8), c: p.iris },
  { d: caja(x - 2, 94, 4, 4), c: OSCURO },
  { d: caja(x, 92, 2, 2), c: '#ffffff' },
]
const ojoNormal = (p, x) => [
  { d: caja(x - 4, 90, 8, 2), c: p.cejaOscura },
  { d: caja(x - 6, 94, 12, 4), c: p.blancoOjo },
  ...iris(p, x),
  { d: `${caja(x - 4, 98, 2, 2)}${caja(x + 2, 98, 2, 2)}`, c: p.piel },
]
// 'x' es el centro del ojo y 'fuera', hacia dónde queda la sien (-1 o 1).
export const OJOS = {
  normales: { nombre: 'Normales', ojo: ojoNormal },
  grandes: {
    nombre: 'Grandes',
    ojo: (p, x) => [
      { d: caja(x - 6, 86, 12, 2), c: p.cejaOscura },
      { d: caja(x - 8, 88, 16, 12), c: p.blancoOjo },
      { d: caja(x - 4, 88, 8, 12), c: p.iris },
      { d: caja(x - 2, 90, 4, 8), c: OSCURO },
      { d: caja(x, 88, 4, 4), c: '#ffffff' },
      { d: caja(x - 6, 100, 12, 2), c: p.pielOscura },
    ],
  },
  pequenos: {
    nombre: 'Pequeños',
    ojo: (p, x) => [
      { d: caja(x - 3, 92, 6, 8), c: p.iris },
      { d: caja(x - 3, 92, 2, 2), c: '#ffffff' },
    ],
  },
  rasgados: {
    nombre: 'Rasgados',
    ojo: (p, x, fuera) => [
      { d: caja(x - 6, 94, 12, 4), c: p.blancoOjo },
      { d: caja(x - 4, 94, 8, 4), c: p.iris },
      { d: caja(x - 2, 94, 4, 4), c: OSCURO },
      { d: `M${x - fuera * 7} 95L${x + fuera * 8} 91`, c: p.cejaOscura, g: 2.8 },
    ],
  },
  dormilones: {
    nombre: 'De sueño',
    ojo: (p, x) => [
      ...ojoNormal(p, x),
      { d: caja(x - 6, 88, 12, 6), c: p.pielSombra },
      { d: caja(x - 6, 94, 12, 2), c: p.cejaOscura },
    ],
  },
  pestanas: {
    nombre: 'Con pestañas',
    ojo: (p, x, fuera) => [
      ...ojoNormal(p, x),
      { d: `M${x - fuera * 5} 91L${x + fuera * 6} 90L${x + fuera * 9} 86`, c: OSCURO, g: 2.6 },
      { d: `M${x + fuera * 6} 93L${x + fuera * 10} 91`, c: OSCURO, g: 2 },
    ],
  },
}
export const ojos = (p, elegidos, cerrados) =>
  [84, 116].flatMap((x) =>
    cerrados ? [{ d: caja(x - 5, 96, 10, 2), c: p.cejaOscura }] : elegidos.ojo(p, x, x < 100 ? -1 : 1),
  )

const ceja = (d, g) => (p) => par({ d, c: p.ceja, g })
export const CEJAS = {
  normales: { nombre: 'Normales', formas: ceja('M75 84Q83 79 91 82', 3.6) },
  finas: { nombre: 'Finas', formas: ceja('M74 83Q82 76 92 81', 2.2) },
  gruesas: { nombre: 'Gruesas', formas: ceja('M74 83Q83 77 92 81', 6) },
  rectas: { nombre: 'Rectas', formas: ceja('M74 82L92 82', 4) },
  altas: { nombre: 'De sorpresa', formas: ceja('M74 78Q83 70 92 76', 3.6) },
  enfado: { nombre: 'De enfado', formas: ceja('M74 78L92 85', 4) },
  uniceja: { nombre: 'Uniceja', formas: (p) => [{ d: 'M74 84Q84 78 100 83Q116 78 126 84', c: p.ceja, g: 4.6 }] },
}

export const NARICES = {
  normal: { nombre: 'Normal', formas: (p) => [{ d: 'M100 94C100 101 96 105 102 107', c: p.pielOscura, g: 2.4 }] },
  chata: { nombre: 'Pequeña', formas: (p) => [{ d: 'M97 105Q100 108 103 105', c: p.pielOscura, g: 2.4 }] },
  ancha: {
    nombre: 'Ancha',
    formas: (p) => [
      { d: ovalo(100, 104, 9, 6), c: p.pielSombra },
      { d: 'M91 106Q95 110 100 107Q105 110 109 106', c: p.pielOscura, g: 2.4 },
    ],
  },
  grande: {
    nombre: 'Grande',
    formas: (p) => [
      { d: 'M98 86C97 96 90 101 91 107C92 113 108 113 108 107C108 101 103 96 103 86Z', c: p.pielSombra },
      { d: 'M103 88C103 97 109 101 108 107C107 112 97 112 93 109', c: p.pielOscura, g: 2.4 },
    ],
  },
  aguilena: { nombre: 'Aguileña', formas: (p) => [{ d: 'M99 84C100 90 107 94 106 101C105 106 102 109 98 108', c: p.pielOscura, g: 2.6 }] },
  respingona: { nombre: 'Respingona', formas: (p) => [{ d: 'M98 94C98 100 101 101 105 101C104 106 100 107 97 106', c: p.pielOscura, g: 2.4 }] },
  payaso: {
    nombre: 'De payaso',
    formas: () => [
      { d: ovalo(100, 104, 9), c: '#d23a3a' },
      { d: caja(94, 98, 4, 4), c: '#f3b1a8' },
    ],
  },
}

export const BOCAS = {
  sonrisa: { nombre: 'Sonrisa', formas: (p) => [{ d: 'M88 120Q100 130 112 120', c: p.boca, g: 3 }] },
  seria: { nombre: 'Seria', formas: (p) => [{ d: 'M90 123L110 123', c: p.boca, g: 3 }] },
  dientes: {
    nombre: 'Con dientes',
    formas: (p) => [
      { d: 'M85 117L115 117C114 130 107 134 100 134C93 134 86 130 85 117Z', c: '#5a1f24' },
      { d: 'M87 117L113 117L112 123L88 123Z', c: '#ffffff' },
      { d: 'M85 117L115 117', c: p.boca, g: 2.2 },
    ],
  },
  pintada: {
    nombre: 'Pintada',
    formas: () => [
      { d: 'M86 120Q94 116 100 119Q106 116 114 120Q100 133 86 120Z', c: '#c02f4c' },
      { d: 'M88 121L112 121', c: '#7a1c32', g: 2 },
    ],
  },
  gruesa: {
    nombre: 'Labios gruesos',
    formas: (p) => [
      { d: 'M86 121Q94 115 100 118Q106 115 114 121Q100 136 86 121Z', c: p.boca },
      { d: 'M89 122L111 122', c: p.pielOscura, g: 2 },
    ],
  },
  lado: { nombre: 'De medio lado', formas: (p) => [{ d: 'M90 124C98 126 108 123 113 117', c: p.boca, g: 3 }] },
  triste: { nombre: 'Mustia', formas: (p) => [{ d: 'M89 126Q100 117 111 126', c: p.boca, g: 3 }] },
  lengua: {
    nombre: 'Con la lengua',
    formas: (p) => [
      { d: 'M98 122L110 121L110 131C108 137 100 137 98 131Z', c: '#e0707c' },
      { d: 'M104 123L104 130', c: '#b84a58', g: 2 },
      { d: 'M87 119Q100 126 113 119', c: p.boca, g: 3 },
    ],
  },
}

export const MARCAS = {
  nada: { nombre: 'Nada', formas: () => [] },
  pecas: {
    nombre: 'Pecas',
    formas: (p) => [{ d: [[74, 106], [80, 104], [78, 110], [86, 108], [112, 108], [118, 104], [120, 110], [126, 106], [96, 98]].map(([x, y]) => caja(x, y, 2, 2)).join(''), c: p.pielOscura }],
  },
  coloretes: { nombre: 'Coloretes', formas: (p) => par({ d: ovalo(77, 109, 6, 4), c: p.colorete }) },
  lunar: { nombre: 'Lunar', formas: (p) => [{ d: caja(114, 112, 3, 3), c: p.pielOscura }] },
  arrugas: {
    nombre: 'Arrugas',
    formas: (p) => [
      { d: 'M88 70Q100 67 112 70M91 63Q100 61 109 63', c: p.pielSombra, g: 2 },
      ...par({ d: 'M72 95L68 92M72 99L68 100M86 111Q81 116 83 121', c: p.pielSombra, g: 2 }),
    ],
  },
  cicatriz: { nombre: 'Cicatriz', formas: (p) => [{ d: 'M122 76L128 104M121 86L128 84M123 96L130 94', c: p.colorete, g: 2 }] },
}

const pendiente = (...formas) => (p) => formas.flatMap((forma) => par({ c: p.joya, ...forma }))
export const PENDIENTES = {
  nada: { nombre: 'Nada', formas: () => [] },
  botones: { nombre: 'De botón', formas: pendiente({ d: ovalo(62, 111, 6) }) },
  aros: { nombre: 'Aros', formas: pendiente({ d: ovalo(60, 118, 7, 8), g: 6.4 }) },
  largos: { nombre: 'Largos', formas: pendiente({ d: 'M61 108L61 126', g: 6.4 }, { d: ovalo(61, 130, 6, 7) }) },
  uno: { nombre: 'Uno solo', formas: (p) => [{ d: ovalo(139, 117, 6, 7), c: p.joya, g: 6.4 }] },
}

// Tiñen el pelo que ya está pintado, sea cual sea el peinado.
const rayas = 'M72 50L62 100L56 160M88 40L82 72M104 36L104 72M120 40L124 72M132 52L139 100L144 160'
export const MECHAS = {
  nada: { nombre: 'Un solo color' },
  canas: { nombre: 'Salteadas', formas: [{ d: rayas, g: 3 }] },
  sienes: { nombre: 'En las sienes', formas: par({ d: 'M40 60L64 60L74 84L72 114L40 114Z' }) },
  raices: { nombre: 'Raíces', formas: [{ d: ovalo(100, 14, 70, 40) }] },
  puntas: { nombre: 'Puntas', formas: [{ d: caja(0, 126, 200, 80) }] },
  mitad: { nombre: 'Mitad y mitad', formas: [{ d: caja(100, 0, 100, 200) }] },
}

/* ---------- Pelo, barba, gafas y sombreros ---------- */

// Peinados: 'detras' va por detrás del cuerpo y 'delante', encima de la cara.
const RECOGIDO = 'M64 92C56 50 76 36 100 36C124 36 144 50 136 92L133 92C132 74 120 62 100 60C80 62 68 74 67 92Z'
const RAYA = 'M60 100C54 56 76 35 100 35C124 35 146 56 140 100C138 84 131 75 120 69C110 65 103 60 100 53C97 60 90 65 80 69C69 75 62 84 60 100Z'
const FLEQUILLO = 'M60 98C54 56 76 35 104 36C136 38 146 66 140 98C136 82 126 70 110 60C100 74 80 80 68 82C64 86 62 92 60 98Z'

const ONDAS = [
  [60, 58, 11], [72, 40, 12], [90, 29, 12], [110, 25, 12], [128, 32, 13], [142, 48, 13], [146, 68, 11], [57, 78, 9],
]

const RIZOS = [
  [62, 92, 9], [138, 90, 9], [60, 78, 11], [140, 76, 11], [62, 62, 12], [138, 60, 12], [72, 48, 13],
  [128, 46, 13], [87, 39, 13], [104, 36, 13], [118, 40, 12], [80, 60, 12], [97, 55, 13], [115, 57, 12],
  [128, 66, 9], [71, 72, 9],
]

export const PELOS = {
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
  lado: {
    nombre: 'De lado',
    delante: (p) => [
      { d: 'M63 96C59 70 60 50 74 42C88 30 118 29 130 41C141 50 141 72 137 96L133 96C133 84 132 76 128 68C116 70 98 67 86 60C78 64 69 72 67 96Z', c: p.pelo },
      { d: 'M80 52C94 42 110 42 122 48M88 58C100 52 116 54 128 60', c: p.peloLuz, g: 2.6 },
    ],
  },
  tupe: {
    nombre: 'Tupé',
    delante: (p) => [
      { d: 'M62 96C57 62 66 46 84 42L118 42C136 46 143 62 138 96L134 96C134 82 132 74 128 66L74 66C69 74 67 82 66 96Z', c: p.peloRapado },
      { d: 'M66 72C58 50 72 32 94 29C118 25 140 38 141 62C141 68 139 72 136 75C133 67 128 63 120 62C112 72 104 76 96 77C98 71 97 67 94 64C86 71 78 73 74 78C73 72 70 70 66 72Z', c: p.pelo },
      { d: 'M80 52C92 42 108 40 122 46M92 60C104 52 116 52 128 57', c: p.peloLuz, g: 2.6 },
    ],
  },
  ondas: {
    nombre: 'Ondulado',
    delante: (p) => [
      { d: 'M61 100C52 92 49 76 53 62C55 44 68 32 82 28C94 18 116 16 130 26C146 32 154 50 151 66C151 78 146 88 139 97L134 94C135 82 131 74 124 70C112 74 98 70 88 62C80 66 71 72 69 84L67 100Z', c: p.pelo },
      ...ONDAS.map(([x, y, r]) => ({ d: ovalo(x, y, r), c: p.pelo })),
      { d: 'M60 70C64 54 74 44 88 40M78 56C88 42 102 36 118 38M100 58C112 48 126 46 138 54', c: p.peloLuz, g: 2.6 },
      { d: 'M128 66C136 62 142 66 145 74M58 88C58 82 60 78 63 75M96 30C104 24 114 24 120 28', c: p.peloSombra, g: 2.6 },
    ],
  },
  afro: {
    nombre: 'Afro',
    detras: (p) => [{ d: ovalo(100, 70, 62, 58), c: p.pelo }],
    delante: (p) => [
      { d: 'M60 96C44 40 74 16 100 16C126 16 156 40 140 96C138 78 124 64 100 64C76 64 62 78 60 96Z', c: p.pelo },
      ...[[64, 40], [82, 26], [104, 22], [126, 30], [142, 48], [90, 46], [112, 44], [52, 66], [148, 72], [128, 56], [72, 58]].map(
        ([x, y]) => ({ d: `M${x - 5} ${y + 2}Q${x} ${y - 5} ${x + 5} ${y + 1}`, c: p.peloLuz, g: 2.2 }),
      ),
    ],
  },
  cresta: {
    nombre: 'Cresta',
    delante: (p) => [
      { d: 'M64 88C60 52 76 41 100 41C124 41 140 52 136 88L133 88C132 74 127 67 118 65C106 62 94 62 82 65C73 67 68 74 67 88Z', c: p.peloRapado },
      { d: 'M84 66C82 40 84 20 92 8L97 18L101 4L106 17L113 9C118 24 118 44 116 66C106 62 94 62 84 66Z', c: p.pelo },
      { d: 'M92 24L92 56M101 20L101 56M109 24L109 56', c: p.peloSombra, g: 2.2 },
    ],
  },
  coronilla: {
    nombre: 'Con entradas',
    delante: (p) => [
      ...par({ d: 'M62 96C55 74 60 58 72 52C74 62 70 72 67 80L67 96Z', c: p.pelo }),
      ...par({ d: 'M63 74C63 66 66 60 70 58', c: p.peloSombra, g: 2.2 }),
      { d: 'M90 52C92 42 104 38 112 43M97 53C102 45 110 45 116 50', c: p.pelo, g: 2 },
    ],
  },
  mullet: {
    nombre: 'Mullet',
    detras: (p) => [
      { d: 'M62 90C54 116 56 140 48 168C62 174 70 170 76 164L124 164C130 170 138 174 152 168C144 140 146 116 138 90Z', c: p.peloSombra },
      ...par({ d: 'M62 120C62 138 60 152 56 166', c: p.peloOscuro, g: 2.4 }),
    ],
    delante: (p) => [
      { d: 'M62 96C54 52 74 32 100 32C126 32 146 52 138 96L134 96L132 72L122 78L114 68L104 78L94 68L84 78L76 70L67 78L66 96Z', c: p.pelo },
      { d: 'M78 46L82 60M96 40L96 58M114 42L112 58', c: p.peloLuz, g: 2.6 },
    ],
  },
  lisa: {
    nombre: 'Lisa con flequillo',
    detras: (p) => [{ d: 'M100 30C64 29 55 58 55 92C55 122 50 142 49 158C49 170 58 175 70 174L88 164L112 164L130 174C142 175 151 170 151 158C150 142 145 122 145 92C145 58 136 29 100 30Z', c: p.peloSombra }],
    delante: (p) => [
      { d: 'M62 104C54 54 76 31 100 31C124 31 146 54 138 104L133 102L131 88C124 83 112 80 102 81C90 79 76 83 69 88L67 102Z', c: p.pelo },
      ...par({ d: 'M63 84C55 108 55 130 50 150C49 164 54 171 64 171C73 160 71 126 67 100Z', c: p.pelo }),
      { d: 'M86 46L80 78M102 44L100 77M118 48L124 80', c: p.peloLuz, g: 2.4 },
      { d: 'M94 46L91 76M111 46L114 78M65 108L62 148M135 108L138 148', c: p.peloSombra, g: 2.4 },
    ],
  },
  bob: {
    nombre: 'Corte recto',
    detras: (p) => [{ d: 'M100 32C58 30 52 60 52 90L50 134L150 134L148 90C148 60 142 30 100 32Z', c: p.peloSombra }],
    delante: (p) => [
      { d: 'M60 106C52 54 76 33 100 33C124 33 148 54 140 106L133 106L132 80C112 84 88 84 68 80L67 106Z', c: p.pelo },
      ...par({ d: 'M61 84L51 134L70 134L67 100Z', c: p.pelo }),
      { d: 'M76 50C88 42 104 41 118 46', c: p.peloLuz, g: 2.6 },
    ],
  },
  coleta: {
    nombre: 'Coleta alta',
    detras: (p) => [
      { d: 'M108 30C130 4 164 24 160 68C158 98 166 112 152 134C146 112 142 100 140 78C138 54 128 42 108 42Z', c: p.pelo },
      { d: 'M126 28C144 30 150 52 149 76C149 96 154 108 152 122', c: p.peloSombra, g: 2.6 },
    ],
    delante: (p) => [
      { d: RECOGIDO, c: p.pelo },
      { d: 'M108 32L122 42', c: p.peloOscuro, g: 5 },
      { d: 'M74 70C78 56 88 48 104 42M128 74C126 62 122 54 114 46', c: p.peloSombra, g: 2.4 },
    ],
  },
  rastas: {
    nombre: 'Rastas',
    detras: (p) => [52, 64, 76, 124, 136, 148].flatMap((x) => [{ d: `M${100 + (x - 100) * 0.7} 60L${x} 110L${x - (100 - x) * 0.06} 168`, c: p.peloSombra, g: 10 }]),
    delante: (p) => [
      { d: RAYA, c: p.pelo },
      ...par({ d: 'M66 62L58 100L55 158', c: p.pelo, g: 9 }),
      ...par({ d: 'M74 56C68 66 64 80 63 92', c: p.peloLuz, g: 2.2 }),
      ...[104, 118, 132, 146].flatMap((y) => par({ d: `M52 ${y}L62 ${y + 3}`, c: p.peloOscuro, g: 2 })),
      ...par({ d: 'M51 128L60 128', c: p.joya, g: 4 }),
    ],
  },
  calvo: { nombre: 'Sin pelo', delante: (p) => [{ d: 'M108 54C116 56 122 61 125 68', c: p.pielLuz, g: 3 }] },
}

const BARBA_FINA = 'M66 98C66 128 82 144 100 144C118 144 134 128 134 98C132 110 127 117 120 121C114 115 107 113 100 114C93 113 86 115 80 121C73 117 68 110 66 98Z'
const MANDIBULA = 'M66 100C66 129 82 145 100 145C118 145 134 129 134 100C131 118 121 134 100 135C79 134 69 118 66 100Z'
const BARBA_CORTA = 'M65 92C65 128 80 147 100 147C120 147 135 128 135 92C133 104 129 112 122 117C116 111 108 109 100 111C92 109 84 111 78 117C71 112 67 104 65 92Z'

export const BARBAS = {
  ninguna: { nombre: 'Sin barba', formas: () => [] },
  dias: {
    nombre: 'De tres días',
    formas: (p) => [
      { d: BARBA_FINA, c: p.barbaSuave, sobre: [p.piel, p.pielMedia] },
      { d: MANDIBULA, c: p.barbaMedia, sobre: [p.piel, p.pielMedia, p.barbaSuave] },
    ],
  },
  recortada: {
    nombre: 'Recortada',
    formas: (p) => [
      { d: BARBA_CORTA, c: p.barbaMedia },
      { d: 'M88 121Q100 131 112 121Q100 124 88 121Z', c: p.boca },
    ],
  },
  bigote: {
    nombre: 'Bigote',
    formas: (p) => [{ d: 'M80 119C84 111 95 108 100 112C105 108 116 111 120 119C113 121 106 119 100 116C94 119 87 121 80 119Z', c: p.barba }],
  },
  mostacho: {
    nombre: 'Mostacho',
    formas: (p) => [
      { d: 'M72 114C78 118 86 108 94 109Q100 110 106 109C114 108 122 118 128 114C128 124 116 126 100 118C84 126 72 124 72 114Z', c: p.barba },
      { d: 'M80 119C86 118 90 114 95 113', c: p.barbaLuz, g: 2.2 },
    ],
  },
  perilla: {
    nombre: 'Perilla',
    formas: (p) => [
      { d: 'M88 129C95 133 105 133 112 129C115 141 109 149 100 149C91 149 85 141 88 129Z', c: p.barba },
      { d: 'M95 138L97 145M104 138L103 145', c: p.barbaSombra, g: 2.2 },
    ],
  },
  barba: {
    nombre: 'Barba',
    formas: (p) => [
      { d: 'M64 90C62 130 79 152 100 152C121 152 138 130 136 90C132 106 124 113 113 112C106 108 94 108 87 112C76 113 68 106 64 90Z', c: p.barba },
      { d: 'M66 104C66 130 82 150 98 152C84 144 74 126 74 110Z', c: p.barbaSombra },
      { d: 'M88 121Q100 131 112 121Q100 124 88 121Z', c: p.boca },
      { d: 'M112 138C118 134 122 128 124 122', c: p.barbaLuz, g: 2.4 },
    ],
  },
  larga: {
    nombre: 'Larga',
    formas: (p) => [
      { d: 'M64 90C62 126 70 146 80 168C88 184 112 184 120 168C130 146 138 126 136 90C132 106 124 113 113 112C106 108 94 108 87 112C76 113 68 106 64 90Z', c: p.barba },
      { d: 'M66 104C66 130 74 152 88 176C80 150 74 126 74 110Z', c: p.barbaSombra },
      { d: 'M88 121Q100 131 112 121Q100 124 88 121Z', c: p.boca },
      { d: 'M92 140L94 164M102 142L102 170M112 138L109 162', c: p.barbaLuz, g: 2.2 },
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

export const GAFAS = {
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
  finas: {
    nombre: 'De metal',
    formas: (p) => montura(p, [...PATILLAS, { d: LENTE + LENTE_DERECHA, g: 2 }]),
  },
  gato: {
    nombre: 'De gato',
    formas: (p) =>
      montura(p, [
        ...PATILLAS,
        { d: 'M66 82L94 87C98 98 92 107 84 107C74 107 70 100 66 82ZM134 82L106 87C102 98 108 107 116 107C126 107 130 100 134 82Z', g: 2.8 },
        { d: 'M66 83L93 87M134 83L107 87', g: 4.4 },
      ]),
  },
  corazon: {
    nombre: 'De corazón',
    formas: (p) => [
      ...montura(p, [...PATILLAS, ...par({ d: 'M83 112C68 102 67 92 72 87C77 83 82 86 83 91C84 86 89 83 94 87C99 92 98 102 83 112Z' })]),
      { d: 'M74 94L79 89M108 94L113 89', c: '#ffffff', g: 2.2 },
    ],
  },
  buceo: {
    nombre: 'De buceo',
    formas: (p) => [
      { d: 'M62 82H138V108H112L100 98L88 108H62Z', c: p.gafas },
      { d: 'M68 87H132V103H114L100 93L86 103H68Z', c: '#a9d6dc' },
      { d: 'M74 98L83 89M112 98L121 89', c: '#ffffff', g: 2.4 },
      { d: 'M146 34L146 112L132 128', c: p.gafas, g: 6 },
      { d: 'M146 34L146 44', c: '#e0703f', g: 6 },
    ],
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

// Los sombreros aplastan el pelo: lo que queda por encima de 'corte' no se pinta.
export const CABEZAS = {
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
  pamela: {
    nombre: 'Pamela',
    corte: 70,
    formas: (p) => [
      { d: 'M66 66C64 34 80 24 100 24C120 24 136 34 134 66Z', c: p.cabeza },
      { d: 'M66 66C66 40 76 28 88 26C80 38 78 52 80 66Z', c: p.cabezaSombra },
      { d: 'M66 54C86 60 114 60 134 54L134 66L66 66Z', c: p.cabezaOscura },
      { d: 'M14 76C40 58 76 60 100 60C124 60 160 58 186 76C160 90 130 82 100 82C70 82 40 90 14 76Z', c: p.cabeza },
      { d: 'M20 79C50 84 80 80 100 80C120 80 150 84 180 79', c: p.cabezaSombra, g: 3 },
      { d: 'M62 65C84 62 116 62 138 65', c: p.cabezaClara, g: 2.4 },
    ],
  },
  bandana: {
    nombre: 'Pañuelo',
    corte: 58,
    formas: (p) => [
      { d: 'M136 64L156 58L150 70L160 80L138 74Z', c: p.cabezaSombra },
      { d: 'M62 72C58 42 78 32 100 32C122 32 142 42 138 72C120 62 80 62 62 72Z', c: p.cabeza },
      { d: 'M62 72C80 62 120 62 138 72', c: p.cabezaOscura, g: 3 },
      ...[[78, 48], [94, 42], [112, 44], [126, 54], [88, 56], [106, 56]].map(([x, y]) => ({ d: caja(x, y, 4, 4), c: p.cabezaClara })),
    ],
  },
  corona: {
    nombre: 'Corona',
    formas: () => [
      { d: 'M70 52L64 18L82 34L100 10L118 34L136 18L130 52Z', c: '#e0b23f' },
      { d: 'M70 52L64 18L76 30L80 52Z', c: '#b98a26' },
      { d: 'M70 47H130', c: '#b98a26', g: 3 },
      { d: caja(97, 32, 6, 6), c: '#c23f3f' },
      { d: caja(78, 38, 4, 4), c: '#3f83b5' },
      { d: caja(118, 38, 4, 4), c: '#3f83b5' },
    ],
  },
  vikingo: {
    nombre: 'Vikingo',
    corte: 66,
    formas: () => [
      ...par({ d: 'M64 52C44 54 36 38 40 14C48 28 56 34 70 36Z', c: CREMA }),
      { d: 'M62 68C58 38 76 26 100 26C124 26 142 38 138 68Z', c: '#8b9793' },
      { d: 'M62 68C60 44 70 32 84 28C76 40 74 54 76 68Z', c: '#69756f' },
      { d: 'M100 26L100 62', c: '#5a6561', g: 5 },
      { d: 'M60 62C84 58 116 58 140 62L140 72C116 68 84 68 60 72Z', c: '#5a6561' },
      { d: [70, 84, 112, 126].map((x) => caja(x, 63, 4, 4)).join(''), c: '#e0b23f' },
    ],
  },
}
