// Los fondos dibujados, para cuando no hay fotos.
const aImagen = async (texto) => {
  const imagen = new Image()
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`
  await imagen.decode()
  return imagen
}

// 'svg' es el Paisaje del viaje, ya pintado en la página
export function comoImagen(svg) {
  const copia = svg.cloneNode(true)
  copia.setAttribute('width', 1600)
  copia.setAttribute('height', 800)
  return aImagen(new XMLSerializer().serializeToString(copia))
}

const bombillas = (y) =>
  `<path d="M-10 ${y}Q200 ${y + 70} 410 ${y}" fill="none" stroke="#1a1530" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9
    const [cx, cy] = [420 * t - 10, y + 140 * t * (1 - t) + 6]
    return `<circle cx="${cx}" cy="${cy}" r="12" fill="#ffd27a" opacity=".25"/><circle cx="${cx}" cy="${cy}" r="5" fill="#ffe3a3"/>`
  }).join('')}`
const ventanas = (sitios, ancho) =>
  sitios
    .map(
      ([x, y], i) =>
        `<rect x="${x}" y="${y}" width="${ancho}" height="44" rx="13" fill="${i % 3 === 1 ? '#ffcf7d' : '#241c38'}"/><rect x="${x - 5}" y="${y + 44}" width="${ancho + 10}" height="5" fill="#1d162e"/>`,
    )
    .join('')

// Un callejón de noche, para la portada de la revista
let callejon
export const deNoche = () =>
  (callejon ??= aImagen(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600" viewBox="0 0 400 400"><defs><linearGradient id="n" x2="0" y2="1"><stop stop-color="#2a2350"/><stop offset="1" stop-color="#8a4a5f"/></linearGradient></defs><rect width="400" height="400" fill="url(#n)"/><circle cx="215" cy="92" r="20" fill="#fff2cf"/><path fill="#3a2a4a" d="M0 0h110l22 400H0Z"/><path fill="#46304f" d="M400 0H300l-26 400h126Z"/>${ventanas([[20, 60], [66, 60], [24, 140], [72, 142], [28, 224], [78, 226]], 28)}${ventanas([[322, 50], [362, 52], [318, 134], [360, 136], [312, 220], [356, 222]], 26)}<path d="M116 112Q210 134 296 108" stroke="#ddd" fill="none"/>${[[140, '#e8e2c4'], [172, '#c2502f'], [206, '#6fa3b8'], [238, '#f3efe6']].map(([x, color]) => `<path fill="${color}" d="M${x} 119h24v34l-6 4-6-4-6 4-6-4Z"/>`).join('')}${bombillas(182)}${bombillas(142)}<path fill="#2a1f36" d="M130 330h146l60 70H90Z"/></svg>`,
  ))
