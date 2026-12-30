import { logger } from '../logger.js'

export function notFound(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' })
}

// Middleware de errores centralizado: Express lo reconoce por tener 4 parámetros.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status ?? err.statusCode ?? 500

  // Los 5xx escritos a propósito con httpError (por ejemplo, un servicio sin configurar) sí se explican
  if (status >= 500 && !err.expose) {
    logger.error({ err }, 'Error no controlado')
    // Nunca enviar el stack trace a la usuaria.
    return res.status(500).json({ error: 'Error interno del servidor' })
  }

  res.status(status).json({ error: err.expose ? err.message : 'Petición no válida' })
}
