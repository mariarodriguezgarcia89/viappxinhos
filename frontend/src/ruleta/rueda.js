// Cuentas de la ruleta. Los ángulos van en grados, desde arriba y en el sentido de las agujas.
export const DURACION = 5200 // lo que tarda en pararse; lo mismo que .rueda-disco en index.css
const VUELTAS = 6
const COLORES = ['#1f6b57', '#e9b44c', '#85508f', '#7cc0a8', '#2f6aa3', '#d98a5f']

// Dos trozos vecinos nunca son del mismo color, tampoco el último y el primero.
export const colorDe = (i, total) => COLORES[i === total - 1 && i % COLORES.length === 0 && i > 0 ? 2 : i % COLORES.length]

// Hasta dónde hay que girar, siempre hacia delante, para que el trozo 'i' quede bajo la flecha.
// 'azar' (de 0 a 1) decide en qué parte del trozo se para, sin acercarse a los bordes.
export function giroHasta(i, total, giro, azar = Math.random()) {
  const trozo = 360 / total
  const destino = 360 - (i + 0.5 + (azar - 0.5) * 0.7) * trozo
  return giro - (giro % 360) + VUELTAS * 360 + destino
}

export function trozo(i, total, radio) {
  const punto = (angulo) => {
    const rad = (angulo * Math.PI) / 180
    return `${(radio * Math.sin(rad)).toFixed(2)} ${(-radio * Math.cos(rad)).toFixed(2)}`
  }
  const [desde, hasta] = [(i * 360) / total, ((i + 1) * 360) / total]
  return `M0 0L${punto(desde)}A${radio} ${radio} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${punto(hasta)}Z`
}

export const EN_JUEGO = [
  'conducir',
  'bajar la basura',
  'dormir en el sofá',
  'fregar los platos',
  'ir a por hielo',
  'despertar al resto',
  'pedir la cuenta',
  'madrugar a por el pan',
]
export const LARGO_MAXIMO = 60
