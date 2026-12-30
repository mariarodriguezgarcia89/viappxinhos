import pino from 'pino'
import { config } from './config.js'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (config.isProduction ? 'info' : 'debug'),
  // Nunca registrar credenciales ni tokens.
  redact: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password', 'req.body.actual', 'req.body.codigo'],
  transport: config.isProduction || config.nodeEnv === 'test'
    ? undefined
    : { target: 'pino-pretty', options: { colorize: true } },
})
