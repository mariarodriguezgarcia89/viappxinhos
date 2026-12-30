// Convierte formas vectoriales en pixel art: mira el centro de cada píxel, sin suavizar.
// Una forma es { d, c } (relleno) o { d, c, g } (línea de grosor g). El trazo 'd' admite
// M, L, H, V, C, Q y Z en mayúsculas. 'sobre' limita la forma a los píxeles de esos colores y 'dx' y 'dy' la desplazan.

const PASOS = 12 // tramos rectos en los que se parte cada curva

const leidos = new Map()

// Pasa un trazo a listas de puntos. Se guarda, porque las piezas se repiten mucho.
function leer(d) {
  if (leidos.has(d)) return leidos.get(d)
  const lineas = []
  let linea
  const trozos = d.match(/[A-Z]|-?\d*\.?\d+/g)
  let i = 0
  let orden
  const numero = () => Number(trozos[i++])
  while (i < trozos.length) {
    if (/[A-Z]/.test(trozos[i])) orden = trozos[i++]
    if (orden === 'Z') {
      linea.push(linea[0])
      continue
    }
    if (orden === 'M') {
      linea = [[numero(), numero()]]
      lineas.push(linea)
      orden = 'L'
      continue
    }
    const [x, y] = linea.at(-1)
    if (orden === 'H') linea.push([numero(), y])
    else if (orden === 'V') linea.push([x, numero()])
    else if (orden === 'L') linea.push([numero(), numero()])
    else {
      const p = Array.from({ length: orden === 'C' ? 6 : 4 }, numero)
      for (let n = 1; n <= PASOS; n += 1) {
        const t = n / PASOS
        const s = 1 - t
        const punto = (k) =>
          orden === 'C'
            ? s ** 3 * [x, y][k] + 3 * s * s * t * p[k] + 3 * s * t * t * p[k + 2] + t ** 3 * p[k + 4]
            : s * s * [x, y][k] + 2 * s * t * p[k] + t * t * p[k + 2]
        linea.push([punto(0), punto(1)])
      }
    }
  }
  leidos.set(d, lineas)
  return lineas
}

// Pinta las formas en orden. 'marco' es { x, y, ancho, alto, pixel }: la zona del dibujo
// que se ve, en píxeles, y cuántas unidades mide cada uno. Devuelve filas de colores.
export function pintar(formas, { x, y, ancho, alto, pixel }) {
  const filas = Array.from({ length: alto }, () => Array(ancho).fill(null))
  // Primer píxel cuyo centro queda en la coordenada o después de ella.
  const indice = (valor, origen, tope) => Math.min(tope, Math.max(0, Math.ceil((valor - origen) / pixel - 0.5)))

  for (const { d, c, g, sobre, desde = -Infinity, dx: mueveX = 0, dy: mueveY = 0 } of formas) {
    const [x0, y0] = [x - mueveX, y - mueveY]
    const lineas = leer(d)
    const pinta = (i, j) => {
      if (!sobre || sobre.includes(filas[j][i])) filas[j][i] = c
    }
    if (g) {
      // Línea: los píxeles a menos de medio grosor de cada tramo.
      const radio = g / 2
      for (const linea of lineas) {
        for (let n = 1; n < linea.length; n += 1) {
          const [x1, y1] = linea[n - 1]
          const [x2, y2] = linea[n]
          const [dx, dy] = [x2 - x1, y2 - y1]
          const largo = dx * dx + dy * dy || 1
          const finX = indice(Math.max(x1, x2) + radio, x0, ancho)
          const finY = indice(Math.max(y1, y2) + radio, y0, alto)
          for (let j = indice(Math.max(desde, Math.min(y1, y2) - radio), y0, alto); j < finY; j += 1) {
            const y = y0 + (j + 0.5) * pixel - y1
            for (let i = indice(Math.min(x1, x2) - radio, x0, ancho); i < finX; i += 1) {
              const x = x0 + (i + 0.5) * pixel - x1
              const t = Math.min(1, Math.max(0, (x * dx + y * dy) / largo))
              if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= radio * radio) pinta(i, j)
            }
          }
        }
      }
      continue
    }
    // Relleno: en cada fila, los tramos entre cada par de cruces (regla par-impar).
    const cruces = new Map()
    for (const linea of lineas) {
      for (let n = 0, m = linea.length - 1; n < linea.length; m = n, n += 1) {
        const [x1, y1] = linea[n]
        const [x2, y2] = linea[m]
        if (y1 === y2) continue
        const pendiente = (x2 - x1) / (y2 - y1)
        const fin = indice(Math.max(y1, y2), y0, alto)
        for (let j = indice(Math.max(desde, Math.min(y1, y2)), y0, alto); j < fin; j += 1) {
          const cruce = pendiente * (y0 + (j + 0.5) * pixel - y1) + x1
          const fila = cruces.get(j)
          if (fila) fila.push(cruce)
          else cruces.set(j, [cruce])
        }
      }
    }
    for (const [j, puntos] of cruces) {
      if (puntos.length > 2) puntos.sort((m, n) => m - n)
      else if (puntos[0] > puntos[1]) puntos.reverse()
      for (let n = 0; n < puntos.length; n += 2) {
        const hasta = indice(puntos[n + 1], x0, ancho)
        for (let i = indice(puntos[n], x0, ancho); i < hasta; i += 1) pinta(i, j)
      }
    }
  }
  return filas
}

// Contorno de un píxel alrededor de la figura (por abajo no: el retrato va cortado).
export function contornear(filas, tinta) {
  return filas.map((fila, y) =>
    fila.map((color, x) => {
      if (!color) return null
      const borde = !fila[x - 1] || !fila[x + 1] || !filas[y - 1]?.[x] || (filas[y + 1] && !filas[y + 1][x])
      return borde ? tinta : color
    }),
  )
}

// Un trazo SVG por color: pocos elementos aunque haya muchos píxeles.
export function trazos(filas) {
  const porColor = new Map()
  filas.forEach((fila, y) => {
    for (let x = 0; x < fila.length; ) {
      const color = fila[x]
      let fin = x + 1
      while (fin < fila.length && fila[fin] === color) fin += 1
      if (color) porColor.set(color, `${porColor.get(color) ?? ''}M${x} ${y}h${fin - x}v1h${x - fin}z`)
      x = fin
    }
  })
  return [...porColor]
}
