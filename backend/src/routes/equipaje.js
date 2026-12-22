import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { esquemaEquipaje, esquemaEquipajeHecho } from '../viajes/esquemas.js'

const COLUMNAS = 'id, texto, hecho'

// RF8. Igual que las actividades: el acceso al viaje ya está comprobado y todo filtra por viaje_id.
export const equipajeRouter = Router({ mergeParams: true })

const noEncontrado = () => httpError(404, 'Eso ya no está en la lista')

equipajeRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM equipaje_items WHERE viaje_id = $1 ORDER BY created_at, id`,
    [req.params.viajeId],
  )
  res.json({ equipaje: rows })
})

equipajeRouter.post('/', validar(esquemaEquipaje), async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO equipaje_items (texto, viaje_id, creada_por) VALUES ($1, $2, $3) RETURNING ${COLUMNAS}`,
    [req.body.texto, req.params.viajeId, req.usuariaId],
  )
  res.status(201).json({ elemento: rows[0] })
})

// Se envía el valor final y no "cambiar": si dos personas marcan a la vez, queda marcado.
equipajeRouter.patch('/:id', validarId('id'), validar(esquemaEquipajeHecho), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE equipaje_items SET hecho = $1 WHERE viaje_id = $2 AND id = $3 RETURNING ${COLUMNAS}`,
    [req.body.hecho, req.params.viajeId, req.params.id],
  )
  if (!rows[0]) throw noEncontrado()
  res.json({ elemento: rows[0] })
})

equipajeRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM equipaje_items WHERE viaje_id = $1 AND id = $2', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rowCount) throw noEncontrado()
  res.status(204).end()
})
