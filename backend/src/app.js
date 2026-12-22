import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import { config } from './config.js'
import { logger } from './logger.js'
import { healthRouter } from './routes/health.js'
import { crearAuthRouter } from './routes/auth.js'
import { crearViajesRouter } from './routes/viajes.js'
import { notFound, errorHandler } from './middlewares/errors.js'

export function createApp(opciones = {}) {
  const app = express()

  app.disable('x-powered-by')
  // Render pone un proxy delante: así el rate limiting ve la IP real.
  if (config.isProduction) app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigins }))
  app.use(express.json({ limit: '100kb' }))
  if (config.nodeEnv !== 'test') app.use(pinoHttp({ logger }))

  app.use('/health', healthRouter)
  app.use('/auth', crearAuthRouter(opciones.auth))
  app.use('/viajes', crearViajesRouter(opciones.viajes))

  app.use(notFound)
  app.use(errorHandler)

  return app
}
