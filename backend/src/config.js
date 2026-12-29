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
  // Secreto para firmar los JWT. Largo y aleatorio; distinto en cada entorno.
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  // Notificaciones con la app cerrada (Web Push). Sin claves, la app funciona igual pero no las ofrece.
  vapid: {
    publica: process.env.VAPID_PUBLICA,
    privada: process.env.VAPID_PRIVADA,
    contacto: process.env.VAPID_CONTACTO || 'https://viappxinhos.vercel.app',
  },
  // Lo que presenta la tarea diaria de los recordatorios. Sin él, no se admite ninguna.
  cronSecret: process.env.CRON_SECRET,
}

if (!config.jwtSecret || config.jwtSecret.length < 32) {
  throw new Error('Falta JWT_SECRET (mínimo 32 caracteres) en las variables de entorno')
}
