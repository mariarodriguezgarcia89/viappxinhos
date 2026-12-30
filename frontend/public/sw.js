// Hace dos cosas: abrir la app sin conexión y recibir las notificaciones con la app cerrada.

// Al construir la app, vite.config.js pone aquí sus archivos. En desarrollo no hay: no se guarda nada.
const ARCHIVOS = []
const VERSION = ''

const PREFIJO = 'app-'
const PACIENCIA = 3000

self.addEventListener('install', (evento) => {
  self.skipWaiting()
  if (ARCHIVOS.length > 0) evento.waitUntil(caches.open(PREFIJO + VERSION).then((cajon) => cajon.addAll(ARCHIVOS)))
})

// Se conserva la versión anterior por si queda alguna ventana abierta con ella.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then(async (nombres) => {
      const viejas = nombres.filter((nombre) => nombre.startsWith(PREFIJO) && nombre !== PREFIJO + VERSION)
      await Promise.all(viejas.slice(0, -1).map((nombre) => caches.delete(nombre)))
      await self.clients.claim()
    }),
  )
})

const guardado = async (peticion) =>
  (await (await caches.open(PREFIJO + VERSION)).match(peticion, { ignoreVary: true })) ?? caches.match(peticion, { ignoreVary: true })

// La página, de la red si contesta pronto; si no, la guardada.
async function pagina(peticion) {
  const deLaRed = fetch(peticion)
  const tarde = new Promise((_, fallar) => setTimeout(() => fallar(new Error('Tarda')), PACIENCIA))
  try {
    return await Promise.race([deLaRed, tarde])
  } catch {
    return (await guardado('/')) ?? deLaRed
  }
}

self.addEventListener('fetch', (evento) => {
  const { request: peticion } = evento
  if (ARCHIVOS.length === 0 || peticion.method !== 'GET' || new URL(peticion.url).origin !== self.location.origin) return
  if (peticion.mode === 'navigate') evento.respondWith(pagina(peticion))
  else evento.respondWith(guardado(peticion).then((copia) => copia ?? fetch(peticion)))
})

// El mensaje lo escribe el servidor (backend/src/notificaciones).

self.addEventListener('push', (evento) => {
  const { titulo, texto, ruta, etiqueta } = evento.data?.json() ?? {}
  evento.waitUntil(Promise.all([
    self.registration.showNotification(titulo ?? 'viAppxiños', {
      body: texto ?? 'Hay novedades en tus viajes',
      icon: '/corazon-192.png',
      badge: '/insignia-96.png',
      tag: etiqueta,
      lang: 'es',
      data: { ruta: ruta ?? '/' },
    }),
    // Si la app está abierta, que mire si hay algo nuevo (un grito, por ejemplo)
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((ventanas) => ventanas.forEach((ventana) => ventana.postMessage({ novedad: true }))),
  ]))
})

// Al tocarla: si la app ya está abierta, se le pide que cambie de pantalla; si no, se abre ahí.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const { ruta } = evento.notification.data
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (ventanas) => {
      const abierta = ventanas.find((ventana) => ventana.frameType === 'top-level')
      if (!abierta) return self.clients.openWindow(ruta)
      abierta.postMessage({ ir: ruta })
      return abierta.focus()
    }),
  )
})
