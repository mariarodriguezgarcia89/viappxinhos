import 'dotenv/config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Los tests comparten base de datos: un archivo detrás de otro.
    fileParallelism: false,
    testTimeout: 20000,
    env: {
      NODE_ENV: 'test',
      // Los tests usan su propia rama de Neon (test), nunca dev ni producción.
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      // Claves de mentira: en los tests no sale ninguna notificación de verdad.
      VAPID_PUBLICA: 'publica-de-prueba',
      VAPID_PRIVADA: 'privada-de-prueba',
      BREVO_API_KEY: 'clave-de-prueba',
      CORREO_REMITENTE: 'app@ejemplo.test',
      CRON_SECRET: 'secreto-de-los-recordatorios-de-prueba',
      JWT_SECRET: process.env.JWT_SECRET ?? 'secreto-solo-para-tests-0123456789abcdef',
    },
  },
})
