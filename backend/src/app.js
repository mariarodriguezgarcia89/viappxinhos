import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import { config } from './config.js'
import { logger } from './logger.js'
import { healthRouter } from './routes/health.js'
import { notFound, errorHandler } from './middlewares/errors.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigins }))
  app.use(express.json({ limit: '100kb' }))
  if (config.nodeEnv !== 'test') app.use(pinoHttp({ logger }))

  app.use('/health', healthRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
