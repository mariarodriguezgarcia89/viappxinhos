// Copia en el dispositivo de lo último que ha contestado la API, para verlo sin conexión.
// Se vacía al cerrar sesión. Si el navegador no deja guardar (o no queda sitio), la app funciona igual.
const CAJON = 'viajes-guardados'
const FECHA = 'X-Guardado'
const direccion = (ruta) => `/guardado${ruta}`

async function conCajon(accion) {
  try {
    return await accion(await caches.open(CAJON))
  } catch {
    return null
  }
}

export function guardar(ruta, valor) {
  const esArchivo = valor instanceof Blob
  const headers = { [FECHA]: new Date().toISOString(), 'Content-Type': esArchivo ? valor.type : 'application/json' }
  return conCajon((cajon) => cajon.put(direccion(ruta), new Response(esArchivo ? valor : JSON.stringify(valor), { headers })))
}

// { valor, cuando } o null si no se había guardado.
export const leer = (ruta) =>
  conCajon(async (cajon) => {
    const copia = await cajon.match(direccion(ruta))
    if (!copia) return null
    const esJson = copia.headers.get('Content-Type') === 'application/json'
    return { valor: await (esJson ? copia.json() : copia.blob()), cuando: copia.headers.get(FECHA) }
  })

export const borrar = (ruta) => conCajon((cajon) => cajon.delete(direccion(ruta)))

// Las rutas guardadas que empiezan así.
export const guardadasBajo = async (inicio) =>
  (await conCajon(async (cajon) =>
    (await cajon.keys())
      .map(({ url }) => decodeURI(new URL(url).pathname).replace(/^\/guardado/, ''))
      .filter((ruta) => ruta.startsWith(inicio)),
  )) ?? []

// Un viaje que ya no existe, o del que ya no se es parte, se quita con todo lo suyo.
export const borrarBajo = async (inicio) => {
  await Promise.all((await guardadasBajo(inicio)).map(borrar))
}

export const vaciar = async () => {
  if ('caches' in window) await caches.delete(CAJON).catch(() => {})
}
