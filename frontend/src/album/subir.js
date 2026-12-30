import { guardar } from '../conexion/guardado.js'
import { reducir } from '../fotos/propias.js'
import { diaDeLaFoto } from './dia.js'

const GRANDE = { lado: 1600, maximo: 390 * 1024 }
const MINI = { lado: 400, maximo: 70 * 1024 }

async function reducida(imagen, medidas) {
  const { blob, url } = await reducir(imagen, medidas)
  URL.revokeObjectURL(url)
  return blob
}

async function preparar(archivo) {
  const imagen = await createImageBitmap(archivo)
  try {
    return { foto: await reducida(imagen, GRANDE), mini: await reducida(imagen, MINI), dia: await diaDeLaFoto(archivo) }
  } finally {
    imagen.close() // si no, con muchas seguidas el móvil se queda sin memoria
  }
}

// Sube las fotos de una en una. 'alSubir' recibe cada foto guardada. Devuelve cuántas no se han podido
// abrir; si falla el servidor, para y lanza el error: las anteriores ya están subidas.
export async function subirFotos(pedir, ruta, archivos, alSubir) {
  let malas = 0
  for (const [i, archivo] of archivos.entries()) {
    let lista
    try {
      lista = await preparar(archivo)
    } catch {
      malas++
      continue
    }
    const formulario = new FormData()
    formulario.set('foto', lista.foto)
    formulario.set('mini', lista.mini)
    formulario.set('dia', lista.dia)
    formulario.set('ultima', i === archivos.length - 1 ? 'si' : 'no')
    const { foto } = await pedir(ruta, { method: 'POST', body: formulario })
    await guardar(`${ruta}/${foto.id}`, lista.foto)
    await guardar(`${ruta}/${foto.id}/mini`, lista.mini)
    alSubir(foto)
  }
  return malas
}
