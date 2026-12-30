const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' })

export const enEuros = (centimos) => formato.format(centimos / 100)

// Las que no llevan decimales (yenes, pesos chilenos) salen sin ellos
export const enMoneda = (centesimas, moneda) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: moneda, useGrouping: 'always' }).format(centesimas / 100)

// Para el campo de texto: 1250 → '12,50'
export const paraEscribir = (centimos) => (centimos ? (centimos / 100).toFixed(2).replace('.', ',') : '')

// '12,5', '1.234,50 €' o '1234.5' → céntimos. null si no es un importe.
// Un solo separador con tres cifras detrás es de miles: «1.200» son mil doscientos.
export function leerImporte(texto) {
  const limpio = texto.replace(/€|eur(os?)?/gi, '').replace(/\s/g, '')
  const partes = limpio.match(/^(\d+|\d{1,3}(?:\.\d{3})+(?!\.)|\d{1,3}(?:,\d{3})+(?!,))(?:[.,](\d{1,2}))?$/)
  if (!partes) return null
  const [, entero, decimales = ''] = partes
  return Number(entero.replace(/[.,]/g, '')) * 100 + Number(decimales.padEnd(2, '0'))
}

// El precio de una reserva es texto libre: solo vale si dice que son euros.
export const euros = (precio) => (/€|eur/i.test(precio ?? '') ? leerImporte(precio) : null)
