// Notificaciones con la app cerrada, en este dispositivo.
// Estados: 'no' (el navegador no puede), 'instalar' (iPhone: antes hay que añadir la app a la
// pantalla de inicio), 'bloqueadas' (se dijo que no en el navegador), 'apagadas' y 'activas'.

const CLAVE_APAGADAS = 'viappxinhos.sin-notificaciones'

const esApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const suscripcionActual = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()

export async function estadoNotificaciones() {
  if (esApple() && !instalada()) return 'instalar'
  if (!puede()) return 'no'
  if (Notification.permission === 'denied') return 'bloqueadas'
  return Notification.permission === 'granted' && (await suscripcionActual()) ? 'activas' : 'apagadas'
}

const aBytes = (base64url) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (letra) => letra.charCodeAt(0))

// Algunos navegadores no contestan nunca si no llegan a su servicio de notificaciones
const conLimite = (promesa) =>
  Promise.race([promesa, new Promise((_, fallar) => setTimeout(() => fallar(new Error('Sin respuesta')), 20000))])

async function suscribir(pedir, saludar) {
  const { clave } = await pedir('/notificaciones/clave')
  if (!clave) throw new Error('Ahora mismo las notificaciones no están disponibles.')
  await navigator.serviceWorker.register('/sw.js')
  const { pushManager } = await navigator.serviceWorker.ready
  const opciones = { userVisibleOnly: true, applicationServerKey: aBytes(clave) }
  let suscripcion
  try {
    suscripcion = await conLimite(pushManager.subscribe(opciones))
  } catch (err) {
    // Se quedó una de cuando el servidor tenía otra clave
    const vieja = await pushManager.getSubscription()
    if (!vieja) throw err
    await vieja.unsubscribe()
    suscripcion = await conLimite(pushManager.subscribe(opciones))
  }
  const { endpoint, keys } = suscripcion.toJSON()
  await pedir('/notificaciones', { method: 'POST', body: { endpoint, keys, saludar } })
}

// Hay que llamarla al tocar un botón: si no, el navegador no deja preguntar.
export async function activarNotificaciones(pedir) {
  if ((await Notification.requestPermission()) !== 'granted') return
  try {
    await suscribir(pedir, true)
  } catch (err) {
    if (err.status !== undefined) throw err // el servidor ya explica qué ha pasado
    throw new Error('No se han podido activar. Prueba otra vez dentro de un rato.', { cause: err })
  }
  localStorage.removeItem(CLAVE_APAGADAS)
}

export async function desactivarNotificaciones(pedir) {
  localStorage.setItem(CLAVE_APAGADAS, 'si')
  const suscripcion = await suscripcionActual()
  if (!suscripcion) return
  await suscripcion.unsubscribe()
  await pedir('/notificaciones', { method: 'DELETE', body: { endpoint: suscripcion.endpoint } })
}

// Al abrir la app con sesión: si en este dispositivo ya se dio permiso, se renueva la suscripción
// (caducan) y se pone a nombre de quien ha entrado.
export async function renovarNotificaciones(pedir) {
  if (!puede() || Notification.permission !== 'granted' || localStorage.getItem(CLAVE_APAGADAS)) return
  await suscribir(pedir, false)
}

// Al cerrar sesión: que no le lleguen a quien coja luego el dispositivo. El servidor la olvida solo
// en cuanto falla el siguiente envío.
export async function soltarNotificaciones() {
  if (puede()) await (await suscripcionActual())?.unsubscribe()
}
