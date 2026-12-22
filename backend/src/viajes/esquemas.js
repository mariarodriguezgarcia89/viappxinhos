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
    // Solo http(s): un enlace "javascript:" se ejecutaría al pulsarlo.
    enlace_reserva: z.preprocess(
      (valor) => (typeof valor === 'string' && valor.trim() === '' ? null : valor),
      z
        .string({ error: 'El enlace no es válido' })
        .trim()
        .max(2000, 'El enlace es demasiado largo')
        .pipe(z.url({ protocol: /^https?$/, error: 'El enlace tiene que empezar por https://' }))
        .nullish()
        .transform((valor) => valor ?? null),
    ),
    fecha_entrada: fecha,
    fecha_salida: fecha,
  })
  .refine((alojamiento) => alojamiento.fecha_salida > alojamiento.fecha_entrada, {
    path: ['fecha_salida'],
    message: 'La salida tiene que ser posterior a la entrada',
  })

// Se acepta en minúsculas y con espacios o guiones, por si se escribe a mano.
export const esquemaCodigo = z.object({
  codigo: z
    .string({ error: 'Escribe el código' })
    .transform((valor) => valor.replace(/[\s-]/g, '').toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{6,20}$/, 'Ese código no es válido')),
})
