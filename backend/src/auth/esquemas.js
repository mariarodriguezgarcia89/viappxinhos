import { z } from 'zod'

const email = z
  .string({ error: 'El email es obligatorio' })
  .trim()
  .toLowerCase()
  .max(254, 'El email es demasiado largo')
  .pipe(z.email({ error: 'El email no es válido' }))

export const esquemaRegistro = z.object({
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(60, 'El nombre puede tener como máximo 60 caracteres'),
  email,
  // bcrypt solo usa los primeros 72 bytes, por eso el máximo.
  password: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña puede tener como máximo 72 caracteres'),
  aceptaPrivacidad: z.literal(true, {
    error: 'Debes aceptar la política de privacidad',
  }),
})

export const esquemaLogin = z.object({
  email,
  password: z.string({ error: 'La contraseña es obligatoria' }).min(1, 'La contraseña es obligatoria'),
})
