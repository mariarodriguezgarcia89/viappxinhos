// Los premios del viaje, en el orden en que se votan. Los ids son los mismos que en el servidor.
export const PREMIOS = [
  { id: 'tarde', nombre: 'El reloj parado', motivo: 'Por llegar tarde hasta a desayunar', icono: 'reloj', color: '#2f6aa3' },
  { id: 'queja', nombre: 'La queja de oro', motivo: 'Por protestar con calor, con frío y con hambre', icono: 'megafono', color: '#a86a00' },
  { id: 'restaurante', nombre: 'El tenedor torcido', motivo: 'Por elegir el peor restaurante', icono: 'cubiertos', color: '#b4532f' },
  { id: 'perdida', nombre: 'La brújula rota', motivo: 'Por decir «es por aquí» y que no fuera', icono: 'mapa', color: '#1f6b57' },
  { id: 'siesta', nombre: 'La almohada de platino', motivo: 'Por dormir en cualquier sitio y postura', icono: 'cama', color: '#4a5f8f' },
  { id: 'maleta', nombre: 'La maleta infinita', motivo: 'Por traer ropa para tres meses', icono: 'maleta', color: '#85508f' },
  { id: 'ronda', nombre: 'La última ronda', motivo: 'Por no querer irse nunca a dormir', icono: 'noche', color: '#43386b' },
  { id: 'alma', nombre: 'El alma del viaje', motivo: 'Porque sin esta persona no habría sido igual', icono: 'estrella', color: '#8a6d00' },
]

// Parte un texto en líneas que quepan. 'mide' devuelve el ancho de un texto.
export function enLineas(texto, ancho, mide) {
  const lineas = []
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const junta = lineas.length ? `${lineas.at(-1)} ${palabra}` : palabra
    if (lineas.length && mide(junta) <= ancho) lineas[lineas.length - 1] = junta
    else lineas.push(palabra)
  }
  return lineas
}
