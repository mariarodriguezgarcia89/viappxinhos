import { abrirPdf } from '../pdf.js'
import { fotoDelPdf } from './fotoDelPdf.js'
import { agruparEnLineas } from './lineas.js'

const MAXIMO_MB = 10
const MAXIMO_PAGINAS = 10

// Lee el PDF en el propio dispositivo: el archivo no se envía a ningún sitio.
// Devuelve { lineas, enlaces, foto } o lanza un error con un mensaje para enseñar.
export async function leerPdf(archivo, { conFoto = false } = {}) {
  if (archivo.size > MAXIMO_MB * 1024 * 1024) throw new Error(`El PDF no puede pasar de ${MAXIMO_MB} MB.`)
  const { pdfjs, tarea } = await abrirPdf(archivo)
  try {
    const pdf = await tarea.promise
    const paginas = await Promise.all(
      Array.from({ length: Math.min(pdf.numPages, MAXIMO_PAGINAS) }, async (_, i) => {
        const pagina = await pdf.getPage(i + 1)
        const [texto, anotaciones] = await Promise.all([pagina.getTextContent(), pagina.getAnnotations()])
        return {
          lineas: agruparEnLineas(texto.items, i),
          enlaces: anotaciones.map((anotacion) => anotacion.url).filter(Boolean),
        }
      }),
    )
    return {
      lineas: paginas.flatMap((p) => p.lineas),
      enlaces: paginas.flatMap((p) => p.enlaces),
      foto: conFoto ? await fotoDelPdf(pdfjs, pdf) : null,
    }
  } catch (err) {
    if (err?.name === 'PasswordException') throw new Error('Ese PDF está protegido con contraseña.', { cause: err })
    throw new Error('Ese archivo no se puede leer. Tiene que ser un PDF.', { cause: err })
  } finally {
    tarea.destroy()
  }
}
