import { Router } from 'express'
import { config } from '../config.js'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { validar } from '../middlewares/validar.js'
import { hayNotificaciones, notificar } from '../notificaciones/enviar.js'
import { esquemaBaja, esquemaSuscripcion } from '../notificaciones/esquemas.js'

const MAXIMO = 10 // dispositivos por persona

// Activar y desactivar las notificaciones en el dispositivo desde el que se pide.
export const notificacionesRouter = Router()
notificacionesRouter.use(requiereSesion)

// Clave pública que necesita el navegador; null si este servidor no las tiene configuradas.
notificacionesRouter.get('/clave', (req, res) => {
  res.json({ clave: hayNotificaciones ? config.vapid.publica : null })
})

notificacionesRouter.post('/', validar(esquemaSuscripcion), async (req, res) => {
  if (!hayNotificaciones) throw httpError(503, 'Las notificaciones no están disponibles')
  const { endpoint, keys, saludar } = req.body
  // Un dispositivo es de quien tiene la sesión abierta en él: si cambia de cuenta, cambia de dueña.
  await pool.query(
    `INSERT INTO suscripciones (endpoint, usuaria_id, p256dh, auth) VALUES ($1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET usuaria_id = excluded.usuaria_id, p256dh = excluded.p256dh,
       auth = excluded.auth, created_at = now()`,
    [endpoint, req.usuariaId, keys.p256dh, keys.auth],
  )
  await pool.query(
    `DELETE FROM suscripciones WHERE usuaria_id = $1 AND endpoint NOT IN (
       SELECT endpoint FROM suscripciones WHERE usuaria_id = $1 ORDER BY created_at DESC LIMIT ${MAXIMO})`,
    [req.usuariaId],
  )
  res.status(204).end()
  if (saludar) {
    notificar([req.usuariaId], {
      titulo: 'viAppxiños',
      texto: 'Listo: te avisaremos por aquí aunque tengas la app cerrada.',
      ruta: '/',
      etiqueta: 'bienvenida',
    })
  }
})

notificacionesRouter.delete('/', validar(esquemaBaja), async (req, res) => {
  await pool.query('DELETE FROM suscripciones WHERE endpoint = $1 AND usuaria_id = $2', [req.body.endpoint, req.usuariaId])
  res.status(204).end()
})
