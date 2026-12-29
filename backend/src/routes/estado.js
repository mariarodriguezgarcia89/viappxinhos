import { Router } from 'express'
import { pool } from '../db.js'
import { validar } from '../middlewares/validar.js'
import { esquemaEstado } from '../viajes/esquemas.js'

// Para añadirlo a una consulta de 'participantes p'. Dura un día.
export const ESTADO_DE_HOY = `(
  SELECT e.estado FROM estados e
  WHERE e.viaje_id = p.viaje_id AND e.usuaria_id = p.usuaria_id AND e.created_at > now() - interval '1 day'
) AS estado`

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export const estadoRouter = Router({ mergeParams: true })

// Cada cual se pone el suyo, o se lo quita con null. El de los demás no se puede tocar.
estadoRouter.put('/', validar(esquemaEstado), async (req, res) => {
  const { viajeId } = req.params
  const { estado } = req.body
  if (estado === null) {
    await pool.query('DELETE FROM estados WHERE viaje_id = $1 AND usuaria_id = $2', [viajeId, req.usuariaId])
  } else {
    await pool.query(
      `INSERT INTO estados (viaje_id, usuaria_id, estado) VALUES ($1, $2, $3)
       ON CONFLICT (viaje_id, usuaria_id) DO UPDATE SET estado = excluded.estado, created_at = now()`,
      [viajeId, req.usuariaId, estado],
    )
  }
  res.status(204).end()
})
