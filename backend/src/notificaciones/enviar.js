import { sendNotification } from 'web-push'
import { config } from '../config.js'
import { pool } from '../db.js'
import { logger } from '../logger.js'

const { publica, privada, contacto } = config.vapid
export const hayNotificaciones = Boolean(publica && privada)

const UN_DIA = 24 * 60 * 60
const opciones = {
  TTL: UN_DIA, // si el móvil está apagado, se guarda hasta un día
  urgency: 'high',
  timeout: 10000,
  ...(hayNotificaciones && { vapidDetails: { subject: contacto, publicKey: publica, privateKey: privada } }),
}

// Lo que habla con Google, Apple y compañía. Los tests lo cambian por otro.
export const mensajero = { enviar: (suscripcion, texto) => sendNotification(suscripcion, texto, opciones) }

// Manda una notificación a todos los dispositivos de esas personas. 'mensaje' es
// { titulo, texto, ruta, etiqueta }: dos con la misma etiqueta no se amontonan en el móvil.
// Nunca falla: si no se puede enviar, el aviso sigue dentro de la app.
export async function notificar(usuarias, mensaje) {
  if (!hayNotificaciones || usuarias.length === 0) return
  try {
    const { rows } = await pool.query(
      'SELECT endpoint, p256dh, auth FROM suscripciones WHERE usuaria_id = ANY($1::uuid[])',
      [usuarias],
    )
    const caducadas = []
    await Promise.all(
      rows.map(async ({ endpoint, p256dh, auth }) => {
        try {
          await mensajero.enviar({ endpoint, keys: { p256dh, auth } }, JSON.stringify(mensaje))
        } catch (err) {
          // El dispositivo ya no existe o ha quitado el permiso
          if (err.statusCode === 404 || err.statusCode === 410) caducadas.push(endpoint)
          else logger.warn({ codigo: err.statusCode, motivo: err.message }, 'No se ha podido enviar una notificación')
        }
      }),
    )
    if (caducadas.length > 0) await pool.query('DELETE FROM suscripciones WHERE endpoint = ANY($1::text[])', [caducadas])
  } catch (err) {
    logger.error({ err }, 'No se han podido enviar las notificaciones')
  }
}
