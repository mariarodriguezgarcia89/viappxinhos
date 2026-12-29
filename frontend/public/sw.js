// Recibe las notificaciones con la app cerrada. El navegador lo arranca cuando llega una.
// El mensaje lo escribe el servidor (backend/src/notificaciones).

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('push', (evento) => {
  const { titulo, texto, ruta, etiqueta } = evento.data?.json() ?? {}
  evento.waitUntil(Promise.all([
    self.registration.showNotification(titulo ?? 'viAppxiños', {
      body: texto ?? 'Hay novedades en tus viajes',
      icon: '/icono-192.png',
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
