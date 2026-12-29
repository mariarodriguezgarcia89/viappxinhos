import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { avisar } from '../viajes/avisar.js'

// Con cuántos días de antelación se empieza a recordar
const DIAS = 7
// El servidor va en UTC: a medianoche en España todavía sería el día anterior.
const HOY = "(now() AT TIME ZONE 'Europe/Madrid')::date"

// Reservas de mis viajes que pronto dejan de poder cancelarse gratis. Se calcula al pedirlo: no hace
// falta ninguna tarea programada (en Render gratis el servidor se duerme).
export const cancelacionesRouter = Router()
cancelacionesRouter.use(requiereSesion)

cancelacionesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, r.nombre, r.tipo, r.cancelar_hasta, r.viaje_id, v.nombre AS viaje, r.reservado_por, u.nombre AS reservo
     FROM (
       SELECT id, viaje_id, nombre, 'alojamiento' AS tipo, cancelar_hasta, reservado_por, se_mantiene FROM alojamientos
       UNION ALL
       SELECT id, viaje_id, origen || ' → ' || destino, tipo, cancelar_hasta, reservado_por, se_mantiene FROM transportes
     ) r
     JOIN participantes p ON p.viaje_id = r.viaje_id AND p.usuaria_id = $1
     JOIN viajes v ON v.id = r.viaje_id
     LEFT JOIN usuarias u ON u.id = r.reservado_por
     WHERE NOT r.se_mantiene AND r.cancelar_hasta BETWEEN ${HOY} AND ${HOY} + ${DIAS}
     ORDER BY r.cancelar_hasta, r.id`,
    [req.usuariaId],
  )
  res.json({ cancelaciones: rows })
})

// Cuelga de cada tipo de reserva (/viajes/:viajeId/alojamientos y /transportes), que ya comprueban
// que se participa en el viaje. 'tabla' y 'nombre' los pone el código, nunca la petición.
export function anadirMantener(router, tabla, nombre) {
  router.post('/:id/mantener', validarId('id'), async (req, res) => {
    const { rows } = await pool.query(
      `UPDATE ${tabla} SET se_mantiene = true WHERE viaje_id = $1 AND id = $2
       RETURNING id, ${nombre} AS nombre, old.se_mantiene AS ya`,
      [req.params.viajeId, req.params.id],
    )
    if (!rows[0]) throw httpError(404, 'Esa reserva no existe')
    if (!rows[0].ya) await avisar(req, 'reserva_mantenida', { id: rows[0].id, detalle: rows[0].nombre })
    res.status(204).end()
  })
}
