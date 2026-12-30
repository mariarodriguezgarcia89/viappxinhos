import { reducir } from '../fotos/propias.js'

const GRIS_1BIT = 1
const RGB = 2

const conLimite = (promesa) =>
  Promise.race([promesa, new Promise((_, falla) => setTimeout(() => falla(new Error('tarda demasiado')), 4000))])

function aLienzo({ bitmap, data, width, height, kind }) {
  if (!bitmap && (!data || kind === GRIS_1BIT)) return null
  const lienzo = document.createElement('canvas')
  lienzo.width = width
  lienzo.height = height
  const pincel = lienzo.getContext('2d')
  if (bitmap) {
    pincel.drawImage(bitmap, 0, 0) // según el navegador, un ImageBitmap o un VideoFrame
    return lienzo
  }
  const rgba = new Uint8ClampedArray(width * height * 4)
  const paso = kind === RGB ? 3 : 4
  for (let i = 0, j = 0; j < rgba.length; i += paso, j += 4) {
    rgba.set([data[i], data[i + 1], data[i + 2], 255], j)
  }
  pincel.putImageData(new ImageData(rgba, width, height), 0, 0)
  return lienzo
}

// La imagen más grande de las dos primeras páginas, si parece una foto y no un logo.
export async function fotoDelPdf(pdfjs, pdf) {
  try {
    const candidatas = []
    for (let n = 1; n <= Math.min(2, pdf.numPages); n++) {
      const pagina = await pdf.getPage(n)
      const { fnArray, argsArray } = await conLimite(pagina.getOperatorList())
      const nombres = new Set(argsArray.filter((_, i) => fnArray[i] === pdfjs.OPS.paintImageXObject).map(([id]) => id))
      for (const nombre of nombres) {
        const almacen = nombre.startsWith('g_') ? pagina.commonObjs : pagina.objs
        const imagen = await conLimite(new Promise((listo) => almacen.get(nombre, listo)))
        const forma = imagen ? imagen.width / imagen.height : 0
        if (imagen?.width >= 280 && imagen.height >= 160 && forma > 0.65 && forma < 2.6) candidatas.push(imagen)
      }
    }
    candidatas.sort((a, b) => b.width * b.height - a.width * a.height)
    const lienzo = candidatas[0] && aLienzo(candidatas[0])
    return lienzo ? await reducir(lienzo) : null
  } catch {
    return null // sin foto, pero con el resto de los datos
  }
}
