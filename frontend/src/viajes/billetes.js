import { guardar } from '../conexion/guardado.js'
import { leerFoto } from '../fotos/propias.js'

const MAXIMO_MB = 2
// Más grandes que las demás fotos, para que el QR se lea bien
const FOTO = { lado: 2000, maximo: 1.5 * 1024 * 1024 }

// Deja listo un archivo para subirlo: el PDF tal cual y las fotos reducidas.
export async function prepararArchivo(archivo, maximoMb = MAXIMO_MB) {
  if (archivo.type.startsWith('image/')) return (await leerFoto(archivo, FOTO)).blob
  if (archivo.size > maximoMb * 1024 * 1024) throw new Error(`El PDF no puede pasar de ${maximoMb} MB.`)
  // Algunos móviles no dicen de qué tipo es
  return new Blob([archivo], { type: 'application/pdf' })
}

export async function subirBillete(pedir, ruta, blob, de) {
  const { billete } = await pedir(`${ruta}/billetes${de ? `?de=${de}` : ''}`, { method: 'POST', body: blob })
  await guardar(`${ruta}/billetes/${billete.id}`, blob) // para verlo ya sin conexión
}
