// El diploma de un premio, dibujado en un lienzo para poder compartirlo como imagen.
import { VISTAS } from '../avatar/piezas.js'
import { AMARILLO, PAPEL, SUAVE, TITULOS, papel } from '../dibujo/papel.js'
import { TRAZOS } from '../dibujo/trazos.js'

export const ANCHO = 900
export const ALTO = 1200

export function pintarDiploma(lienzo, { premio, ganan, viaje, fechas }) {
  const { caja, trazo, escribir, persona, ponerLogo } = papel(lienzo, ANCHO, ALTO)
  const centro = ANCHO / 2

  // Marco de píxeles, con las esquinas mordidas
  caja(premio.color, 0, 0, ANCHO, ALTO)
  caja(PAPEL, 40, 40, ANCHO - 80, ALTO - 80)
  for (const x of [40, ANCHO - 70]) for (const y of [40, ALTO - 70]) caja(premio.color, x, y, 30, 30)
  for (const x of [80, ANCHO - 90]) for (const y of [80, ALTO - 90]) caja(AMARILLO, x, y, 10, 10)

  let y = escribir('Premio', 82, { tam: 34, color: SUAVE })
  y = escribir(premio.nombre, y + 4, { letra: TITULOS, peso: 700, tam: 84, color: premio.color })
  escribir(premio.motivo, y + 12, { tam: 34 })

  // Quien gana, sobre un pedestal con el icono
  const { ancho, alto } = VISTAS.retrato
  const gente = ganan.slice(0, 3)
  const escala = gente.length === 1 ? 5 : gente.length === 2 ? 3 : 2
  const suelo = 860
  const paso = ancho * escala + 16
  gente.forEach((quien, i) => {
    const x = centro + (i - (gente.length - 1) / 2) * paso - (ancho * escala) / 2
    persona(quien, x, suelo - alto * escala, escala, { cambios: ['grito'] })
  })
  caja(premio.color, 130, suelo, ANCHO - 260, 92)
  caja(AMARILLO, 130, suelo, ANCHO - 260, 10)
  trazo(TRAZOS[premio.icono], centro - 30, suelo + 22, 5, '#ffffff')

  const nombres = new Intl.ListFormat('es').format(ganan.map(({ nombre }) => nombre))
  escribir(nombres, suelo + 104, { letra: TITULOS, peso: 700, tam: 64 })
  escribir(`${viaje.nombre} · ${fechas}`, suelo + 184, { tam: 28, color: SUAVE })
  ponerLogo(centro - 102, suelo + 230, 52)
}
