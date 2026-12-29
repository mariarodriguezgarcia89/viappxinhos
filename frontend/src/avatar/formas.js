// Colores para elegir y ayudas para dibujar las piezas del personaje.

export const TINTA = '#12332e'
export const OSCURO = '#1f2b2a'
export const CREMA = '#f4f3e4'

export const PIELES = {
  porcelana: { nombre: 'Porcelana', color: '#f6d6bd' },
  clara: { nombre: 'Clara', color: '#e8b48c' },
  rosada: { nombre: 'Rosada', color: '#e9a78c' },
  dorada: { nombre: 'Dorada', color: '#d59c6b' },
  tostada: { nombre: 'Tostada', color: '#c98f6a' },
  canela: { nombre: 'Canela', color: '#bd8259' },
  morena: { nombre: 'Morena', color: '#965f3e' },
  cacao: { nombre: 'Cacao', color: '#7d4e35' },
  oscura: { nombre: 'Oscura', color: '#6b4230' },
}

export const COLORES_PELO = {
  negro: { nombre: 'Negro', color: '#33403f' },
  oscuro: { nombre: 'Castaño oscuro', color: '#43302a' },
  castano: { nombre: 'Castaño', color: '#5f4331' },
  miel: { nombre: 'Miel', color: '#98693b' },
  rubio: { nombre: 'Rubio', color: '#dcb765' },
  pelirrojo: { nombre: 'Pelirrojo', color: '#a65236' },
  caoba: { nombre: 'Caoba', color: '#7a3034' },
  marengo: { nombre: 'Gris oscuro', color: '#6b6f73' },
  gris: { nombre: 'Gris', color: '#9aa39e' },
  blanco: { nombre: 'Blanco', color: '#dfe3da' },
  azul: { nombre: 'Azul', color: '#3f7396' },
  verde: { nombre: 'Verde', color: '#3f8a70' },
  morado: { nombre: 'Morado', color: '#75598f' },
  rosa: { nombre: 'Rosa', color: '#d483a4' },
}

export const COLORES = {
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
  rojo: { nombre: 'Rojo', color: '#c23f3f' },
  rosa: { nombre: 'Rosa', color: '#d98ba6' },
  lila: { nombre: 'Lila', color: '#8f7bb5' },
  marino: { nombre: 'Azul marino', color: '#2b4160' },
  granate: { nombre: 'Granate', color: '#8a3f46' },
}

export const COLORES_OJOS = {
  negros: { nombre: 'Negros', color: OSCURO },
  marrones: { nombre: 'Marrones', color: '#6f4526' },
  miel: { nombre: 'Miel', color: '#a8752f' },
  verdes: { nombre: 'Verdes', color: '#4f8a55' },
  azules: { nombre: 'Azules', color: '#3f83b5' },
  grises: { nombre: 'Grises', color: '#75868c' },
}

export const JOYAS = {
  dorado: { nombre: 'Dorado', color: '#e0b23f' },
  plateado: { nombre: 'Plateado', color: '#dfe5e4' },
  negro: { nombre: 'Negro', color: '#2a3433' },
  turquesa: { nombre: 'Turquesa', color: '#3fb0a6' },
  rojo: { nombre: 'Rojo', color: '#c23f3f' },
}

const canales = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

// Mezcla dos colores: 0 deja el primero, 1 deja el segundo.
export function mezclar(color, otro, cuanto) {
  const destino = canales(otro)
  const mezcla = canales(color).map((v, i) => Math.round(v + (destino[i] - v) * cuanto))
  return `#${mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export const ovalo = (x, y, rx, ry = rx) => {
  const [a, b] = [rx * 0.55, ry * 0.55]
  return (
    `M${x - rx} ${y}C${x - rx} ${y - b} ${x - a} ${y - ry} ${x} ${y - ry}C${x + a} ${y - ry} ${x + rx} ${y - b} ${x + rx} ${y}` +
    `C${x + rx} ${y + b} ${x + a} ${y + ry} ${x} ${y + ry}C${x - a} ${y + ry} ${x - rx} ${y + b} ${x - rx} ${y}Z`
  )
}
export const caja = (x, y, ancho, alto) => `M${x} ${y}H${x + ancho}V${y + alto}H${x}Z`

// El mismo trazo en el otro lado de la cara. Solo para trazos sin H ni V.
const reflejo = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${200 - x} ${y}`)
export const par = (forma) => [forma, { ...forma, d: reflejo(forma.d) }]
