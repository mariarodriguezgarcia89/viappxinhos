// De qué día es una foto. La cámara lo deja apuntado dentro del JPEG (EXIF); si no está, vale la fecha
// del archivo. Las que llegan por mensajería suelen venir sin él.
import { fechaDeHoy, numeroDeDia } from '../viajes/fechas.js'

const FECHA_ORIGINAL = 0x9003
const DATOS_EXIF = 0x8769

// 'AAAA-MM-DD' o null, a partir de los primeros bytes del archivo
export function diaDeLaCamara(buffer) {
  const datos = new DataView(buffer)
  try {
    if (datos.getUint16(0) !== 0xffd8) return null
    // Los trozos del JPEG van uno detrás de otro, cada uno con su tamaño
    let aqui = 2
    while (datos.getUint16(aqui) !== 0xffe1 || datos.getUint32(aqui + 4) !== 0x45786966) {
      if (datos.getUint8(aqui) !== 0xff || datos.getUint16(aqui) === 0xffda) return null
      aqui += 2 + datos.getUint16(aqui + 2)
    }
    const tiff = aqui + 10
    const alReves = datos.getUint16(tiff) === 0x4949
    const buscar = (tabla, etiqueta) => {
      const cuantas = datos.getUint16(tabla, alReves)
      for (let i = 0; i < cuantas; i++) {
        const entrada = tabla + 2 + i * 12
        if (datos.getUint16(entrada, alReves) === etiqueta) return tiff + datos.getUint32(entrada + 8, alReves)
      }
      return null
    }
    const exif = buscar(tiff + datos.getUint32(tiff + 4, alReves), DATOS_EXIF)
    const donde = exif && buscar(exif, FECHA_ORIGINAL)
    if (!donde) return null
    const texto = String.fromCharCode(...new Uint8Array(buffer, donde, 10))
    return /^(19|20)\d\d:(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])$/.test(texto) ? texto.replaceAll(':', '-') : null
  } catch {
    return null // cortado o mal hecho
  }
}

export async function diaDeLaFoto(archivo) {
  const hoy = fechaDeHoy()
  const fecha = new Date(archivo.lastModified)
  const delArchivo = new Date(fecha - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  const dia = diaDeLaCamara(await archivo.slice(0, 256 * 1024).arrayBuffer()) ?? delArchivo
  // Cámaras sin poner en hora
  return dia >= '2000-01-01' && dia <= hoy ? dia : hoy
}

// Las fotos ya vienen por orden de día: [{ dia, titulo, fotos }]
export function porDias(viaje, fotos) {
  const grupos = []
  for (const foto of fotos) {
    if (grupos.at(-1)?.dia !== foto.dia) grupos.push({ dia: foto.dia, titulo: tituloDelDia(viaje, foto.dia), fotos: [] })
    grupos.at(-1).fotos.push(foto)
  }
  return grupos
}

export function tituloDelDia(viaje, dia) {
  const numero = numeroDeDia(viaje, dia)
  if (numero) return `Día ${numero}`
  return dia < viaje.fecha_inicio ? 'Antes del viaje' : 'A la vuelta'
}
