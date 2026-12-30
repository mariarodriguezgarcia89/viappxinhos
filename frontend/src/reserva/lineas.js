// Junta los trozos sueltos de texto de una página en líneas, de arriba abajo. Cada línea es una
// lista de celdas { texto, x, x2, y, alto, pagina }: un hueco grande separa columnas.
export function agruparEnLineas(trozos, pagina = 0) {
  const piezas = trozos
    .filter((trozo) => trozo.str?.trim())
    .map((trozo) => ({
      texto: trozo.str.normalize('NFC'),
      x: trozo.transform[4],
      x2: trozo.transform[4] + trozo.width,
      y: trozo.transform[5],
      alto: trozo.height || 10,
      pagina,
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x)

  const lineas = []
  for (const pieza of piezas) {
    const linea = lineas.at(-1)
    if (linea && linea[0].y - pieza.y < Math.min(linea[0].alto, pieza.alto) * 0.5) linea.push(pieza)
    else lineas.push([pieza])
  }
  return lineas.map((linea) => {
    const celdas = []
    for (const pieza of linea.sort((a, b) => a.x - b.x)) {
      const anterior = celdas.at(-1)
      const hueco = anterior ? pieza.x - anterior.x2 : Infinity
      if (hueco < pieza.alto * 0.9) {
        anterior.texto += (hueco > pieza.alto * 0.1 ? ' ' : '') + pieza.texto
        anterior.x2 = Math.max(anterior.x2, pieza.x2)
      } else {
        celdas.push({ ...pieza })
      }
    }
    return celdas.map((celda) => ({ ...celda, texto: celda.texto.replace(/\s+/g, ' ').trim() }))
  })
}
