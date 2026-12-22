import { z } from 'zod'

const texto = (campo, max) =>
  z
    .string({ error: `${campo}: es obligatorio` })
    .trim()
    .min(1, `${campo}: es obligatorio`)
    .max(max, `${campo}: puede tener como máximo ${max} caracteres`)

// 'AAAA-MM-DD' y que exista en el calendario. El año se acota para cazar erratas.
const fecha = z.iso
  .date({ error: 'La fecha no es válida' })
  .refine((valor) => valor >= '2000-01-01' && valor <= '2100-12-31', 'La fecha no es válida')

// Un campo opcional vacío se guarda como null.
const opcional = (esquema) =>
  z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? null : valor),
    esquema.nullish().transform((valor) => valor ?? null),
  )

// Solo http(s): un enlace "javascript:" se ejecutaría al pulsarlo.
const enlace = opcional(
  z
    .string({ error: 'El enlace no es válido' })
    .trim()
    .max(2000, 'El enlace es demasiado largo')
    .pipe(z.url({ protocol: /^https?$/, error: 'El enlace tiene que empezar por https://' })),
)

export const esquemaViaje = z
  .object({
    nombre: texto('Nombre', 80),
    destino: texto('Destino', 120),
    fecha_inicio: fecha,
    fecha_fin: fecha,
  })
  .refine((viaje) => viaje.fecha_fin >= viaje.fecha_inicio, {
    path: ['fecha_fin'],
    message: 'La vuelta no puede ser anterior a la ida',
  })

export const esquemaAlojamiento = z
  .object({
    nombre: texto('Nombre', 120),
    direccion: texto('Dirección', 250),
    enlace_reserva: enlace,
    fecha_entrada: fecha,
    fecha_salida: fecha,
  })
  .refine((alojamiento) => alojamiento.fecha_salida > alojamiento.fecha_entrada, {
    path: ['fecha_salida'],
    message: 'La salida tiene que ser posterior a la entrada',
  })

// Los mismos valores que el enum tipo_actividad de la base de datos (RF6)
export const TIPOS_ACTIVIDAD = ['tour', 'restaurante', 'monumento', 'museo', 'sitio_interes', 'otro']

export const esquemaActividad = z.object({
  titulo: texto('Nombre', 120),
  tipo: z.enum(TIPOS_ACTIVIDAD, { error: 'Elige un tipo de la lista' }),
  fecha,
  hora: opcional(
    z.string({ error: 'La hora no es válida' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora no es válida'),
  ),
  lugar: opcional(texto('Lugar', 200)),
  nota: opcional(texto('Nota', 1000)),
  enlace,
})

export const esquemaEquipaje = z.object({ texto: texto('Equipaje', 120) })
export const esquemaEquipajeHecho = z.object({ hecho: z.boolean({ error: 'Valor no válido' }) })

// Se acepta en minúsculas y con espacios o guiones, por si se escribe a mano.
export const esquemaCodigo = z.object({
  codigo: z
    .string({ error: 'Escribe el código' })
    .transform((valor) => valor.replace(/[\s-]/g, '').toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{6,20}$/, 'Ese código no es válido')),
})
