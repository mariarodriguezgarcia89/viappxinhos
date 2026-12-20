import 'dotenv/config'

const nodeEnv = process.env.NODE_ENV ?? 'development'

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT ?? 3000),
  // Orígenes permitidos por CORS, separados por comas. Nunca "*" en producción.
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
}
