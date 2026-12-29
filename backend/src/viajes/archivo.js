// El tipo se saca de cómo empieza el archivo, no de lo que digan las cabeceras.
export function tipoDeArchivo(datos) {
  if (!Buffer.isBuffer(datos)) return null
  if (datos.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf'
  return datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff ? 'image/jpeg' : null
}
