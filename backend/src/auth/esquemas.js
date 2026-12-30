import { z } from 'zod'

const email = z
  .string({ error: 'El email es obligatorio' })
  .trim()
  .toLowerCase()
  .max(254, 'El email es demasiado largo')
  .pipe(z.email({ error: 'El email no es válido' }))

const nombre = z
  .string({ error: 'El nombre es obligatorio' })
  .trim()
  .min(1, 'El nombre es obligatorio')
  .max(60, 'El nombre puede tener como máximo 60 caracteres')

// bcrypt solo usa los primeros 72 bytes, por eso el máximo.
const passwordNueva = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña puede tener como máximo 72 caracteres')

export const esquemaRegistro = z.object({
  nombre,
  email,
  password: passwordNueva,
  aceptaPrivacidad: z.literal(true, {
    error: 'Debes aceptar la política de privacidad',
  }),
})

// El personaje son nombres de piezas. Se comprueba la forma y no cada pieza, para poder
// añadir peinados o ropa sin tocar la API: el frontend ignora las que no conoce.
const pieza = z
  .string({ error: 'Falta una pieza del personaje' })
  .regex(/^[a-zA-Z]{1,20}$/, 'Pieza no válida')

export const PARTES_AVATAR = [
  'piel', 'cuerpo', 'altura', 'tatuaje', 'cara', 'nariz', 'boca', 'marcas', 'ojos', 'colorOjos', 'cejas',
  'pelo', 'colorPelo', 'mechas', 'colorMechas', 'barba', 'colorBarba', 'gafas', 'colorGafas',
  'pendientes', 'colorPendientes', 'ropa', 'colorRopa', 'estampa', 'pantalon', 'colorPantalon',
  'calzado', 'colorCalzado', 'cabeza', 'colorCabeza', 'equipaje', 'colorEquipaje', 'mano',
]

export const esquemaAvatar = z.strictObject(
  Object.fromEntries(PARTES_AVATAR.map((parte) => [parte, pieza])),
)

const passwordActual = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(1, 'La contraseña es obligatoria')

export const esquemaLogin = z.object({
  email,
  password: passwordActual,
  recordar: z.boolean({ error: 'Valor no válido' }).default(true),
})
export const esquemaNombre = z.object({ nombre })
export const esquemaCambiarContrasena = z.object({ actual: passwordActual, password: passwordNueva })
export const esquemaRecuperar = z.object({ email })
export const esquemaRestablecer = z.object({
  codigo: z.string({ error: 'Falta el código del enlace' }).regex(/^[\w-]{43}$/, 'El enlace no está completo'),
  password: passwordNueva,
})
export const esquemaBorrarCuenta = z.object({ password: passwordActual })
