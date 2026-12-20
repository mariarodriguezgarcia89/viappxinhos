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
  // Conexión a PostgreSQL (Neon). Cada entorno usa su propia rama de base de datos.
  databaseUrl: process.env.DATABASE_URL,
}
