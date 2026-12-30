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

const hora = opcional(
  z.string({ error: 'La hora no es válida' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora no es válida'),
)

// Solo http(s): un enlace "javascript:" se ejecutaría al pulsarlo.
const enlace = opcional(
  z
    .string({ error: 'El enlace no es válido' })
    .trim()
    .max(2000, 'El enlace es demasiado largo')
    .pipe(z.url({ protocol: /^https?$/, error: 'El enlace tiene que empezar por https://' })),
)

// Solo fotos de Wikimedia Commons (con su autoría) o subidas a este viaje: si se admitiera cualquier
// dirección, quien la pusiera podría saber cuándo abre la app cada persona.
const deWikimedia = (patron) =>
  z.string().max(2000).pipe(z.url({ protocol: /^https$/, hostname: patron, error: 'La foto no es válida' }))
const foto = opcional(
  z.union(
    [
      z.object({
        url: deWikimedia(/^(upload|thumb)\.wikimedia\.org$/),
        pagina: deWikimedia(/^commons\.wikimedia\.org$/),
        autor: z.string().trim().max(200),
        licencia: z.string().trim().max(60),
      }),
      z.object({ id: z.uuid() }),
    ],
    { error: 'La foto no es válida' },
  ),
)

export const esquemaViaje = z
  .object({
    nombre: texto('Nombre', 80),
    destino: texto('Destino', 120),
    fecha_inicio: fecha,
    fecha_fin: fecha,
    foto,
  })
  .refine((viaje) => viaje.fecha_fin >= viaje.fecha_inicio, {
    path: ['fecha_fin'],
    message: 'La vuelta no puede ser anterior a la ida',
  })

// Los mismos valores que admite la columna alojamientos.sitio
const SITIOS = ['booking', 'airbnb']

export const esquemaAlojamiento = z
  .object({
    nombre: texto('Nombre', 120),
    direccion: texto('Dirección', 250),
    enlace_reserva: enlace,
    fecha_entrada: fecha,
    fecha_salida: fecha,
    sitio: opcional(z.enum(SITIOS, { error: 'Elige Booking o Airbnb' })),
    reservado_por: opcional(z.uuid({ error: 'Elige a alguien del grupo' })),
    numero_reserva: opcional(texto('Número de reserva', 40)),
    pin: opcional(texto('PIN', 20)),
    hora_entrada: hora,
    hora_salida: hora,
    habitacion: opcional(texto('Habitación', 200)),
    huespedes: opcional(texto('Personas', 100)),
    desayuno: opcional(z.boolean({ error: 'Valor no válido' })),
    cancelar_hasta: opcional(fecha),
    cancelacion: opcional(texto('Cancelación', 300)),
    precio: opcional(texto('Precio', 60)),
    telefono: opcional(texto('Teléfono', 40)),
    nota: opcional(texto('Nota', 1000)),
    foto,
  })
  .refine((alojamiento) => alojamiento.fecha_salida > alojamiento.fecha_entrada, {
    path: ['fecha_salida'],
    message: 'La salida tiene que ser posterior a la entrada',
  })
  .refine((a) => !a.cancelar_hasta || a.cancelar_hasta <= a.fecha_entrada, {
    path: ['cancelar_hasta'],
    message: 'No puede ser después de la entrada',
  })

// Los mismos valores que admite la columna transportes.tipo
const TIPOS_TRANSPORTE = ['avion', 'tren', 'autobus', 'barco', 'coche', 'otro']

export const esquemaTransporte = z
  .object({
    tipo: z.enum(TIPOS_TRANSPORTE, { error: 'Elige un tipo de la lista' }),
    origen: texto('Origen', 120),
    destino: texto('Destino', 120),
    fecha_salida: fecha,
    hora_salida: hora,
    fecha_llegada: opcional(fecha),
    hora_llegada: hora,
    punto_salida: opcional(texto('Dónde se coge', 250)),
    compania: opcional(texto('Compañía', 80)),
    numero: opcional(texto('Número', 40)),
    cancelar_hasta: opcional(fecha),
    localizador: opcional(texto('Localizador', 40)),
    precio: opcional(texto('Precio', 60)),
    enlace,
    nota: opcional(texto('Nota', 1000)),
    reservado_por: opcional(z.uuid({ error: 'Elige a alguien del grupo' })),
    viajeros: z.array(z.uuid({ error: 'Elige a gente del grupo' })).max(50, 'Demasiada gente').default([]),
  })
  // Las horas no se comparan: volando hacia el oeste se puede llegar antes de la hora de salida.
  .refine((t) => !t.fecha_llegada || t.fecha_llegada >= t.fecha_salida, {
    path: ['fecha_llegada'],
    message: 'La llegada no puede ser anterior a la salida',
  })
  .refine((t) => !t.cancelar_hasta || t.cancelar_hasta <= t.fecha_salida, {
    path: ['cancelar_hasta'],
    message: 'No puede ser después de la salida',
  })

// Los mismos valores que el enum tipo_actividad de la base de datos (RF6)
export const TIPOS_ACTIVIDAD = ['tour', 'restaurante', 'monumento', 'museo', 'sitio_interes', 'otro']

export const esquemaActividad = z.object({
  titulo: texto('Nombre', 120),
  tipo: z.enum(TIPOS_ACTIVIDAD, { error: 'Elige un tipo de la lista' }),
  fecha,
  hora,
  lugar: opcional(texto('Lugar', 200)),
  nota: opcional(texto('Nota', 1000)),
  enlace,
  foto,
})

// Hasta un millón de euros: de sobra, y evita que una errata desborde la columna.
const centimos = z
  .int({ error: 'Escribe un importe, como 12,50' })
  .min(1, 'Escribe un importe, como 12,50')
  .max(100_000_000, 'El importe es demasiado alto')
const persona = z.uuid({ error: 'Elige a alguien del grupo' })

// Los mismos valores que admite la columna gastos.categoria
const CATEGORIAS = ['comida', 'alojamiento', 'transporte', 'actividad', 'compra', 'otro']

// 'centimos' son euros siempre, y es lo que cuenta. Si se pagó en otra moneda, 'moneda' e 'importe'
// (en centésimas) dicen cuánto fue.
export const esquemaGasto = z
  .object({
    concepto: texto('Concepto', 120),
    centimos,
    categoria: z.enum(CATEGORIAS, { error: 'Elige una categoría de la lista' }),
    fecha,
    pagado_por: persona,
    entre: z
      .array(persona)
      .min(1, 'Elige al menos a una persona')
      .max(50, 'Demasiada gente')
      .transform((personas) => [...new Set(personas)]),
    reserva_id: opcional(z.uuid({ error: 'La reserva no es válida' })),
    moneda: opcional(z.string().regex(/^(?!EUR)[A-Z]{3}$/, 'Elige una moneda de la lista')),
    importe: opcional(
      z.int({ error: 'Escribe un importe, como 12,50' }).min(1, 'Escribe un importe, como 12,50').max(1e12, 'El importe es demasiado alto'),
    ),
  })
  .refine((gasto) => (gasto.moneda === null) === (gasto.importe === null), {
    path: ['importe'],
    message: 'Hacen falta el importe y la moneda',
  })

export const esquemaPago = z
  .object({ de: persona, a: persona, centimos, fecha })
  .refine((pago) => pago.de !== pago.a, { path: ['a'], message: 'Tienen que ser dos personas distintas' })
export const esquemaCambiarPago = z.object({ centimos, fecha })

// Los gastos en los que el resto se queda con la parte de quien se ha ido
export const esquemaAsumir = z.object({
  gastos: z.array(z.uuid({ error: 'Ese gasto no existe' })).min(1, 'Elige al menos un gasto').max(500, 'Demasiados gastos'),
})

// Un punto del mapa, o ninguno si se buscó y no se encontró
export const esquemaCoordenadas = z
  .object({
    texto: texto('Sitio', 400),
    lat: z.number({ error: 'El punto no es válido' }).min(-90).max(90).nullable(),
    lng: z.number({ error: 'El punto no es válido' }).min(-180).max(180).nullable(),
    a_mano: z.boolean({ error: 'Valor no válido' }).default(false),
  })
  .refine((sitio) => (sitio.lat === null) === (sitio.lng === null), { path: ['lat'], message: 'El punto no es válido' })

// Equipaje y tareas
export const esquemaElemento = z.object({ texto: texto('Texto', 120) })
export const esquemaResponsable = z.object({ responsable: persona.nullable() })

export const esquemaGrito = z.object({ texto: texto('Grito', 120) })

// Lo que cada cual le puede poner a su personaje
const ESTADOS = ['ojeras', 'quemado', 'resaca', 'mosqueo', 'amor', 'ducha']
export const esquemaEstado = z.object({ estado: z.enum(ESTADOS, { error: 'Eso no existe' }).nullable() })

const deDocumento = {
  clase: z.enum(['entrada', 'seguro', 'otro'], { error: 'Elige qué es' }),
  nombre: z.string({ error: 'Ponle un nombre' }).trim().min(1, 'Ponle un nombre').max(60, 'Máximo 60 caracteres'),
}
export const esquemaCambiarDocumento = z.object({
  ...deDocumento,
  compartir: z.boolean({ error: 'Valor no válido' }).default(false),
})
export const esquemaDocumento = z.object({
  ...deDocumento,
  solo_yo: z.enum(['si', 'no'], { error: 'Elige quién lo ve' }).transform((valor) => valor === 'si'),
})

// Solo listas de Spotify, y con la dirección justa: quien la pulsa sabe a dónde va.
export const esquemaMusica = z.object({
  musica: z
    .object({
      url: z.string().regex(/^https:\/\/open\.spotify\.com\/playlist\/[A-Za-z0-9]{10,40}$/, 'Ese enlace no es de una lista de Spotify'),
      titulo: opcional(texto('Nombre de la lista', 200)),
    })
    .nullable(),
})

export const esquemaFotoAlbum = z.object({
  dia: fecha,
  ultima: z.enum(['si', 'no'], { error: 'Valor no válido' }).transform((valor) => valor === 'si'),
})
export const esquemaPieAlbum = z.object({ dia: fecha, pie: opcional(texto('Pie de foto', 140)) })

export const esquemaTirada = z.object({
  texto: z.string().trim().min(1, 'Di qué está en juego').max(60, 'Máximo 60 caracteres'),
  entre: z
    .array(z.uuid('Esa persona no existe'))
    .max(100)
    .transform((ids) => [...new Set(ids)])
    .refine((ids) => ids.length >= 2, 'Hacen falta al menos dos personas'),
})

export const PREMIOS = ['tarde', 'queja', 'restaurante', 'perdida', 'siesta', 'maleta', 'ronda', 'alma']
export const esquemaVotoPremio = z.object({ votada: z.uuid('Esa persona no existe') })

const sinRepetir = (lista) => new Set(lista.map((opcion) => opcion.toLowerCase())).size === lista.length
export const esquemaVotacion = z.object({
  pregunta: texto('Pregunta', 120),
  varias: z.boolean({ error: 'Valor no válido' }).default(false),
  opciones: z
    .array(texto('Opción', 120))
    .min(2, 'Escribe al menos dos opciones')
    .max(10, 'Puede haber como máximo 10 opciones')
    .refine(sinRepetir, 'Hay opciones repetidas'),
})
// Las que ya estaban llevan su id y conservan los votos; sin id, son nuevas.
export const esquemaCambiarVotacion = z.object({
  pregunta: texto('Pregunta', 120),
  opciones: z
    .array(z.object({ id: z.uuid({ error: 'Esa opción no existe' }).optional(), texto: texto('Opción', 120) }))
    .max(10, 'Puede haber como máximo 10 opciones')
    .refine((lista) => sinRepetir(lista.map((opcion) => opcion.texto)), 'Hay opciones repetidas'),
})
export const esquemaVoto = z.object({
  opciones: z
    .array(z.uuid({ error: 'Esa opción no existe' }))
    .max(10, 'Demasiadas opciones')
    .transform((lista) => [...new Set(lista)]),
})
export const esquemaCerrada = z.object({ cerrada: z.boolean({ error: 'Valor no válido' }) })
// De una lista se marca o se corrige el texto
export const esquemaRetoque = z
  .object({ hecho: z.boolean({ error: 'Valor no válido' }).optional(), texto: texto('Texto', 120).optional() })
  .refine((cambio) => (cambio.hecho === undefined) !== (cambio.texto === undefined), 'Di qué hay que cambiar')

// Se acepta en minúsculas y con espacios o guiones, por si se escribe a mano.
export const esquemaCodigo = z.object({
  codigo: z
    .string({ error: 'Escribe el código' })
    .transform((valor) => valor.replace(/[\s-]/g, '').toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{6,20}$/, 'Ese código no es válido')),
})
