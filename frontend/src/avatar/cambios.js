// Lo que le pasa a un personaje durante el viaje. Cada cambio puede tocar piezas del avatar, el color
// de la piel ('piel': [color, cuánto]) y añadir formas por detrás o por delante (ver lienzo.js).
import { caja, ovalo, par } from './formas.js'

const AMARILLO = '#f0c23a'
const AMARILLO_OSCURO = '#c9962a'
const HUMO = '#e4e6e0'
const ROJO = '#d6453d'
const HIELO = '#a9d8ea'

const corazon = (x, y, t) =>
  `M${x} ${y + t}L${x - t} ${y}C${x - t} ${y - t * 0.9} ${x - t * 0.2} ${y - t * 0.9} ${x} ${y - t * 0.2}C${x + t * 0.2} ${y - t * 0.9} ${x + t} ${y - t * 0.9} ${x + t} ${y}Z`
const gota = (x, y) => `M${x} ${y - 9}C${x + 7} ${y} ${x + 6} ${y + 7} ${x} ${y + 7}C${x - 6} ${y + 7} ${x - 7} ${y} ${x} ${y - 9}Z`
const mosca = (x, y) => [
  { d: `${ovalo(x - 6, y - 5, 6, 5)}${ovalo(x + 6, y - 5, 6, 5)}`, c: HUMO },
  { d: ovalo(x, y, 4, 6), c: '#1f2b2a' },
]

export const CAMBIOS = {
  // Se los pone cada cual
  ojeras: {
    nombre: 'Ojeras',
    avatar: { ojos: 'dormilones', boca: 'triste', gafas: 'ninguna' },
    formas: (p) => [
      ...par({ d: 'M74 102C78 112 90 112 94 102C90 105 78 105 74 102Z', c: '#6f5578', sobre: [p.piel, p.pielMedia, p.pielSombra] }),
      ...par({ d: 'M75 109C80 114 88 114 93 109', c: p.pielOscura, g: 2 }),
    ],
  },
  quemado: {
    nombre: 'Gamba',
    avatar: { gafas: 'ninguna', boca: 'triste' },
    piel: [ROJO, 0.55],
    // La marca de las gafas de sol, del color de antes
    formas: (p) => [
      { d: `${ovalo(84, 96, 14, 11)}${ovalo(116, 96, 14, 11)}M96 92H104V96H96Z`, c: p.pielDeAntes, sobre: [p.piel, p.pielMedia] },
    ],
  },
  resaca: {
    nombre: 'Resaca',
    avatar: { ojos: 'dormilones', boca: 'triste', cabeza: 'nada', cejas: 'altas', gafas: 'ninguna' },
    piel: ['#86a86a', 0.34],
    // Bolsa de hielo
    formas: () => [
      { d: 'M70 44C62 22 84 14 100 16C118 14 138 22 130 44C118 52 82 52 70 44Z', c: HIELO },
      { d: 'M74 42C68 28 82 20 92 20C84 28 82 38 84 46Z', c: '#d6eff6' },
      { d: 'M92 16L90 6L110 6L108 16Z', c: '#5f9fb8' },
      { d: `${caja(104, 26, 10, 8)}${caja(92, 34, 8, 8)}${caja(114, 36, 8, 6)}`, c: '#f4fbfd' },
    ],
  },
  mosqueo: {
    nombre: 'Mosqueo',
    avatar: { cejas: 'enfado', boca: 'triste', gafas: 'ninguna' },
    piel: [ROJO, 0.22],
    detras: () => par({ d: `${ovalo(48, 88, 9, 8)}`, c: HUMO }).concat(
      par({ d: ovalo(34, 74, 12, 11), c: HUMO }),
      par({ d: ovalo(26, 54, 10, 9), c: '#f7f8f4' }),
    ),
  },
  amor: {
    nombre: 'Amor',
    avatar: { gafas: 'ninguna', boca: 'sonrisa' },
    formas: (p) => [
      ...par({ d: corazon(84, 95, 13), c: '#8f2633' }),
      ...par({ d: corazon(84, 95, 10), c: '#e24a58' }),
      { d: `${caja(78, 90, 4, 4)}${caja(110, 90, 4, 4)}`, c: '#ffffff' },
      ...par({ d: ovalo(76, 116, 8, 5), c: p.colorete, sobre: [p.piel, p.pielMedia] }),
      { d: corazon(150, 56, 13), c: '#e24a58' },
      { d: corazon(42, 40, 10), c: '#e24a58' },
    ],
  },
  ducha: {
    nombre: 'A la ducha',
    avatar: { boca: 'lado' },
    formas: (p) => [
      ...mosca(46, 60),
      ...mosca(154, 44),
      ...mosca(164, 96),
      ...mosca(36, 112),
      ...mosca(100, 10),
      { d: `${caja(72, 112, 6, 4)}${caja(120, 118, 8, 4)}${caja(90, 70, 6, 4)}`, c: p.pielOscura, sobre: [p.piel, p.pielMedia] },
    ],
  },
  // Los pone el tiempo que hace en el viaje
  chubasquero: {
    nombre: 'Chubasquero',
    avatar: { ropa: 'sudadera', colorRopa: 'mostaza', estampa: 'ninguna', cabeza: 'nada' },
    detras: () => [{ d: 'M46 150C34 20 166 20 154 150L140 172L60 172Z', c: AMARILLO_OSCURO }],
    formas: (p) => [
      // El pelo que asoma por fuera de la capucha se borra
      {
        d: 'M-40 -20H260V150H-40ZM46 152C32 14 168 14 154 152Z',
        c: null,
        sobre: [p.pelo, p.peloLuz, p.peloSombra, p.peloOscuro, p.peloRapado, p.mechas, p.mechasSombra],
      },
      { d: 'M46 152C32 14 168 14 154 152L138 170C146 120 142 58 100 58C58 58 54 120 62 170Z', c: AMARILLO },
      { d: 'M62 170C54 120 58 58 100 58C142 58 146 120 138 170', c: AMARILLO_OSCURO, g: 4 },
    ],
  },
  abrigo: {
    nombre: 'Bufanda',
    avatar: (avatar) => (avatar.cabeza === 'nada' ? { cabeza: 'gorro' } : {}),
    formas: (p) => [
      { d: 'M62 146C76 158 124 158 138 146L142 166C124 180 76 180 58 166Z', c: ROJO },
      { d: 'M116 166L136 164L140 216L120 218Z', c: '#b5342f' },
      { d: 'M70 154L68 170M88 158L87 175M106 158L107 175M124 154L127 170M120 182L139 180M121 198L140 196', c: '#f4f3e4', g: 3 },
      { d: ovalo(100, 108, 6, 5), c: ROJO, sobre: [p.piel, p.pielMedia, p.pielSombra] },
    ],
  },
  // Con la boca abierta, para los gritos
  grito: { nombre: 'Gritando', avatar: { boca: 'dientes' } },
  calor: {
    nombre: 'Sofoco',
    avatar: { boca: 'lengua', marcas: 'coloretes' },
    formas: () => [
      { d: gota(62, 72), c: '#6cb6dc' },
      { d: gota(144, 84), c: '#6cb6dc' },
      { d: gota(150, 52), c: '#6cb6dc' },
    ],
  },
}

// Los que se puede poner cada cual, en el orden en que se ofrecen
export const A_ELEGIR = ['ojeras', 'quemado', 'resaca', 'mosqueo', 'amor', 'ducha']
