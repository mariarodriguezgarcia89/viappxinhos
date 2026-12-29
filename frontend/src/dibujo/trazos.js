import { ICONOS } from './iconos.js'

// Cada icono, como el 'd' de un <path> en un dibujo de 12 x 12
export const TRAZOS = Object.fromEntries(
  Object.entries(ICONOS).map(([nombre, filas]) => [
    nombre,
    filas
      .flatMap((fila, y) => [...fila.matchAll(/#+/g)].map((t) => `M${t.index} ${y}h${t[0].length}v1h-${t[0].length}z`))
      .join(''),
  ]),
)
