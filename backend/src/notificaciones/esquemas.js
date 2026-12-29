import { z } from 'zod'

// Solo los servicios de notificaciones de los navegadores. Sin esta lista, cualquiera con cuenta
// podría hacer que el servidor llamara a la dirección que quisiera.
const SERVICIOS = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge en Android, Samsung…
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
]

const endpoint = z
  .string({ error: 'La suscripción no es válida' })
  .max(1000, 'La suscripción no es válida')
  .refine((valor) => {
    if (!URL.canParse(valor)) return false
    const { protocol, hostname, port, username } = new URL(valor)
    return protocol === 'https:' && !port && !username && SERVICIOS.some((servicio) => servicio.test(hostname))
  }, 'Ese navegador no es compatible con las notificaciones')

// Claves del navegador en base64url: 65 y 16 bytes
const clave = (largo) =>
  z
    .string({ error: 'La suscripción no es válida' })
    .regex(new RegExp(`^[A-Za-z0-9_-]{${largo}}=*$`), 'La suscripción no es válida')
    .max(largo + 2, 'La suscripción no es válida')

export const esquemaSuscripcion = z.object({
  endpoint,
  keys: z.object({ p256dh: clave(87), auth: clave(22) }, { error: 'La suscripción no es válida' }),
  // Al activarlas a mano se manda una de prueba; al renovarlas sola, no.
  saludar: z.boolean({ error: 'Valor no válido' }).default(false),
})
export const esquemaBaja = z.object({ endpoint })
