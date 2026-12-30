export const CLASES = {
  entrada: { nombre: 'Entrada', icono: 'qr' },
  seguro: { nombre: 'Seguro', icono: 'escudo' },
  otro: { nombre: 'Otro', icono: 'documento' },
}

// 'entrada_lello-2.pdf' → 'entrada lello 2'
export const nombreDeArchivo = (nombre) =>
  nombre
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 60)
