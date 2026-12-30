// Lo común al álbum y a la revista: hojas A4 dibujadas en un lienzo que acaban en un PDF.
import { diasDelViaje, planesDelDia } from '../viajes/fechas.js'
import { hacerPdf } from './pdf.js'
import { recortes } from './recortes.js'

export const ANCHO = 1000
export const ALTO = 1414
const ESCALA = 1.24 // unos 150 puntos por pulgada

const aJpeg = (lienzo) =>
  new Promise((listo, falla) => {
    lienzo.toBlob(
      (blob) => (blob ? blob.arrayBuffer().then((datos) => listo(new Uint8Array(datos)), falla) : falla(new Error('vacío'))),
      'image/jpeg',
      0.86,
    )
  })

// 'traer' da el Blob de una foto y 'alPasar' recibe cuánto lleva, de 0 a 1.
export function cuaderno({ viaje, actividades, transportes, fotos, traer, alPasar }) {
  const lienzo = document.createElement('canvas')
  const paginas = []
  let faltan = 0

  // Solo los días con algo que contar
  const dias = diasDelViaje(viaje, [
    ...actividades.map(({ fecha }) => fecha),
    ...transportes.map(({ fecha_salida }) => fecha_salida),
    ...fotos.map(({ dia }) => dia),
  ])
    .map((dia) => ({
      dia,
      planes: planesDelDia(dia, actividades, transportes),
      fotos: fotos.filter((foto) => foto.dia === dia),
    }))
    .filter(({ planes, fotos: suyas }) => planes.length + suyas.length > 0)

  return {
    dias,
    // Con el mismo lienzo, para medir antes de dibujar
    medidor: recortes(lienzo, ANCHO, ALTO, ESCALA),
    // Cada hoja se dibuja entera y se guarda antes de empezar la siguiente: no caben todas en memoria
    hoja: async (dibujar) => {
      dibujar(recortes(lienzo, ANCHO, ALTO, ESCALA), paginas.length + 1)
      paginas.push({ jpeg: await aJpeg(lienzo), ancho: lienzo.width, alto: lienzo.height })
    },
    // Las que no llegan se cuentan y no salen
    abrir: async (cuales) => {
      const traidas = await Promise.all(
        cuales.map(async (foto) => {
          try {
            return { ...foto, imagen: await createImageBitmap(await traer(foto)) }
          } catch {
            return null
          }
        }),
      )
      const buenas = traidas.filter(Boolean)
      faltan += traidas.length - buenas.length
      return buenas
    },
    soltar: (cuales) => cuales.forEach(({ imagen }) => imagen.close()),
    vaPor: (i) => alPasar?.(i / (dias.length + 1)),
    acabar: () => {
      lienzo.width = 0 // suelta la memoria, que en el móvil va justa
      return { pdf: hacerPdf(paginas, viaje.nombre), faltan }
    },
  }
}
