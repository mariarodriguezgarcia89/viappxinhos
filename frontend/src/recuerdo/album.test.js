import { describe, expect, it } from 'vitest'
import { cabenJuntos, repartir } from './album.js'

const pieza = (alto, ancha) => ({ alto: () => alto, ancha })

describe('hojas del álbum', () => {
  it('no pierde ni pisa ninguna pieza, y ninguna se sale', () => {
    const piezas = [500, 300, 450, 380, 260, 600, 120, 700, 90].map((alto, i) => pieza(alto, i % 2 === 0))
    const hojas = repartir(piezas, [480, 370], 1100)
    const puestas = hojas.flatMap(({ columnas }) => columnas.flatMap((columna) => columna.piezas))
    expect(puestas).toHaveLength(piezas.length)
    for (const { alto, columnas } of hojas) {
      expect(alto).toBeLessThanOrEqual(1100)
      for (const columna of columnas) {
        columna.piezas.slice(1).forEach(({ y }, i) => expect(y).toBeGreaterThan(columna.piezas[i].y + columna.piezas[i].pieza.alto()))
      }
    }
  })
  it('las fotos van en la columna ancha si está libre', () => {
    const [{ columnas }] = repartir([pieza(300, true), pieza(200)], [370, 480], 1100)
    expect(columnas[1].piezas[0].pieza.ancha).toBe(true)
    expect(columnas[0].piezas).toHaveLength(1)
  })
  it('una pieza más alta que la hoja no la deja vacía ni se queda en bucle', () => {
    expect(repartir([pieza(2000)], [480, 370], 1100)).toHaveLength(1)
  })
  it('dos días cortos comparten hoja y dos largos no', () => {
    expect(cabenJuntos([{ alto: 400 }, { alto: 450 }])).toBe(true)
    expect(cabenJuntos([{ alto: 700 }, { alto: 450 }])).toBe(false)
  })
})
