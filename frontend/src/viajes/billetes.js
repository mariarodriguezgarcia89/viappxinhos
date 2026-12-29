import { leerFoto } from '../fotos/propias.js'

const MAXIMO_MB = 2

// Deja listo un archivo para subirlo: el PDF tal cual y las fotos reducidas.
export async function prepararBillete(archivo) {
  if (archivo.type.startsWith('image/')) return (await leerFoto(archivo)).blob
  if (archivo.size > MAXIMO_MB * 1024 * 1024) throw new Error(`El billete no puede pasar de ${MAXIMO_MB} MB.`)
  // Algunos móviles no dicen de qué tipo es
  return new Blob([archivo], { type: 'application/pdf' })
}

export const subirBillete = (pedir, ruta, blob, de) =>
  pedir(`${ruta}/billetes${de ? `?de=${de}` : ''}`, { method: 'POST', body: blob })

// Los navegadores solo dejan abrir una pestaña en el momento del toque: se abre vacía y luego se llena.
export async function abrirBillete(pedir, ruta) {
  const pestana = window.open('', '_blank')
  try {
    const url = URL.createObjectURL(await pedir(ruta, { comoBlob: true }))
    if (pestana) pestana.location = url
    else window.location.assign(url)
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    pestana?.close()
    throw err
  }
}
