// Quién sale en «El rincón de la morosidad» y cuánto encoge.
// Los altos son los que dejan nítido el dibujo de cuerpo entero (244 = tamaño normal).
const TAMANOS = [
  { desde: 7500, nivel: 3, alto: 61 },
  { desde: 2000, nivel: 2, alto: 122 },
  { desde: 1, nivel: 1, alto: 183 },
]
const SITIO = 190 // píxeles que quedan al lado de quien cobra, en un móvil de 360
// Para que quepan debajo el nombre y el importe
const minimo = (centimos) => (centimos >= 100000 ? 92 : 62)

const encoger = (centimos) => TAMANOS.find(({ desde }) => centimos >= desde)

// De más a menos deuda, los que quepan; 'resto' es cuántos se quedan fuera.
export function rinconDeMorosos(participantes, saldos) {
  const saldo = ({ id }) => saldos[id] ?? 0
  const deben = participantes
    .filter((persona) => saldo(persona) < 0)
    .sort((a, b) => saldo(a) - saldo(b))
    .map((persona) => ({ persona, debe: -saldo(persona), ...encoger(-saldo(persona)) }))
  let ocupado = 0
  const morosos = deben.filter(({ alto, debe }, i) => {
    ocupado += Math.max(minimo(debe), alto / 2)
    return i === 0 || ocupado <= SITIO
  })
  const [cobra] = participantes.filter((persona) => saldo(persona) > 0).sort((a, b) => saldo(b) - saldo(a))
  return { morosos, resto: deben.length - morosos.length, cobra: cobra ?? null }
}

const DICE = {
  1: ['¿Has encogido?', '¿Habéis encogido?'],
  2: ['¿Y lo mío, para cuándo?', '¿Y lo mío, para cuándo?'],
  3: ['Casi ni te veo.', 'Casi ni os veo.'],
}
export const loQueDice = ([peor, otro]) => DICE[peor.nivel][otro ? 1 : 0]
