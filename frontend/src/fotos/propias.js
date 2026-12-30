// Fotos del dispositivo. Mientras se rellena el formulario son { blob, url }; al guardar se suben
// y pasan a ser { id }.
const LADO = 1200
const MAXIMO = 380 * 1024

const aJpeg = (lienzo, calidad) => new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', calidad))

// Reduce cualquier imagen a un JPEG ligero. Al redibujarla se pierden los datos ocultos (dónde y
// cuándo se hizo).
export async function reducir(imagen, { lado = LADO, maximo = MAXIMO } = {}) {
  let escala = Math.min(1, lado / Math.max(imagen.width, imagen.height))
  for (let intento = 0; intento < 5; intento++) {
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    const blob = await aJpeg(lienzo, 0.8)
    if (blob && blob.size <= maximo) return { blob, url: URL.createObjectURL(blob) }
    escala *= 0.75
  }
  throw new Error('Esa foto pesa demasiado. Prueba con otra.')
}

export async function leerFoto(archivo, opciones) {
  let imagen
  try {
    imagen = await createImageBitmap(archivo)
  } catch {
    throw new Error('Ese archivo no se puede abrir como foto. Prueba con otro.')
  }
  return reducir(imagen, opciones)
}

// Lo que se guarda con el plan o el alojamiento.
export async function guardarFoto(pedir, viajeId, foto) {
  if (!foto?.blob) return foto ?? null
  const datos = await pedir(`/viajes/${viajeId}/fotos`, { method: 'POST', body: foto.blob })
  return datos.foto
}
