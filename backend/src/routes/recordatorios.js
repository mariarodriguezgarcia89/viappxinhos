import { createHash, timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import { config } from '../config.js'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { notificar } from '../notificaciones/enviar.js'

const HOY = "(now() AT TIME ZONE 'Europe/Madrid')::date"
const FALTAN = { 0: 'Hoy es el último día', 1: 'Mañana es el último día', 3: 'Quedan 3 días' }

const resumen = (texto) => createHash('sha256').update(texto).digest()
const coincide = (dado) => Boolean(config.cronSecret) && timingSafeEqual(resumen(dado), resumen(config.cronSecret))

// Avisos que dependen de la fecha y no de lo que haga alguien. En Render gratis el servidor se duerme,
// así que lo despierta una vez al día un GitHub Action (.github/workflows/recordatorios.yml).
export const recordatoriosRouter = Router()

recordatoriosRouter.post('/', async (req, res) => {
  if (!coincide((req.headers.authorization ?? '').replace(/^Bearer /, ''))) throw httpError(401, 'No autorizado')
  // Se apuntan antes de enviarlos: si esto se ejecuta dos veces, no se repiten.
  const { rows } = await pool.query(
    `WITH toca AS (
       SELECT r.*, r.cancelar_hasta - ${HOY} AS dias
       FROM (
         SELECT id, viaje_id, nombre, cancelar_hasta FROM alojamientos WHERE NOT se_mantiene
         UNION ALL
         SELECT id, viaje_id, origen || ' → ' || destino, cancelar_hasta FROM transportes WHERE NOT se_mantiene
       ) r
       WHERE r.cancelar_hasta - ${HOY} = ANY($1::int[])
     ), nuevos AS (
       INSERT INTO recordatorios (viaje_id, reserva_id, cancelar_hasta, dias)
       SELECT viaje_id, id, cancelar_hasta, dias FROM toca
       ON CONFLICT DO NOTHING RETURNING reserva_id
     )
     SELECT toca.id, toca.viaje_id, toca.nombre, toca.dias, v.nombre AS viaje,
            (SELECT array_agg(usuaria_id) FROM participantes p WHERE p.viaje_id = toca.viaje_id) AS usuarias
     FROM toca JOIN nuevos ON nuevos.reserva_id = toca.id JOIN viajes v ON v.id = toca.viaje_id`,
    [Object.keys(FALTAN).map(Number)],
  )
  await Promise.all(
    rows.map((reserva) =>
      notificar(reserva.usuarias ?? [], {
        titulo: reserva.viaje,
        texto: `${FALTAN[reserva.dias]} para cancelar gratis «${reserva.nombre}»`,
        ruta: `/viajes/${reserva.viaje_id}/reservas`,
        etiqueta: `cancelar:${reserva.id}`,
      }),
    ),
  )

  // Al día siguiente de volver, si nadie ha abierto todavía los sobres. Va en la misma tabla, con el
  // viaje en lugar de la reserva y -1 días.
  const { rows: premios } = await pool.query(
    `WITH vueltas AS (
       SELECT v.id, v.nombre, v.fecha_fin, (SELECT array_agg(usuaria_id) FROM participantes WHERE viaje_id = v.id) AS usuarias
       FROM viajes v WHERE v.fecha_fin = ${HOY} - 1 AND v.premios_abiertos_at IS NULL
     ), nuevos AS (
       INSERT INTO recordatorios (viaje_id, reserva_id, cancelar_hasta, dias)
       SELECT id, id, fecha_fin, -1 FROM vueltas WHERE cardinality(usuarias) > 1
       ON CONFLICT DO NOTHING RETURNING viaje_id
     )
     SELECT vueltas.* FROM vueltas JOIN nuevos ON nuevos.viaje_id = vueltas.id`,
  )
  await Promise.all(
    premios.map((viaje) =>
      notificar(viaje.usuarias, {
        titulo: viaje.nombre,
        texto: '¿Quién se queja más? Vota los premios del viaje',
        ruta: `/viajes/${viaje.id}/premios`,
        etiqueta: `premios:${viaje.id}`,
      }),
    ),
  )
  res.json({ enviados: rows.length + premios.length })
})
