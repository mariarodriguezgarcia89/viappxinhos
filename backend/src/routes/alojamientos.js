import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { esquemaAlojamiento } from '../viajes/esquemas.js'

const COLUMNAS = 'id, nombre, direccion, enlace_reserva, fecha_entrada, fecha_salida'

// RF7. Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas las
// consultas filtran además por viaje_id: un alojamiento de otro viaje es como si no existiera.
export const alojamientosRouter = Router({ mergeParams: true })

const valores = ({ nombre, direccion, enlace_reserva, fecha_entrada, fecha_salida }) => [
  nombre,
  direccion,
  enlace_reserva,
  fecha_entrada,
  fecha_salida,
]
const noEncontrado = () => httpError(404, 'Ese alojamiento no existe')

alojamientosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM alojamientos WHERE viaje_id = $1 ORDER BY fecha_entrada, created_at`,
    [req.params.viajeId],
  )
  res.json({ alojamientos: rows })
})

alojamientosRouter.post('/', validar(esquemaAlojamiento), async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO alojamientos (nombre, direccion, enlace_reserva, fecha_entrada, fecha_salida, viaje_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNAS}`,
    [...valores(req.body), req.params.viajeId],
  )
  res.status(201).json({ alojamiento: rows[0] })
})

alojamientosRouter.put('/:id', validarId('id'), validar(esquemaAlojamiento), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE alojamientos
     SET nombre = $1, direccion = $2, enlace_reserva = $3, fecha_entrada = $4, fecha_salida = $5
     WHERE viaje_id = $6 AND id = $7 RETURNING ${COLUMNAS}`,
    [...valores(req.body), req.params.viajeId, req.params.id],
  )
  if (!rows[0]) throw noEncontrado()
  res.json({ alojamiento: rows[0] })
})

alojamientosRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM alojamientos WHERE viaje_id = $1 AND id = $2', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rowCount) throw noEncontrado()
  res.status(204).end()
})
