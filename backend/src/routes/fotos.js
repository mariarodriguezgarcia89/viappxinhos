import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { enviarFoto, fotoJpeg } from '../middlewares/fotoJpeg.js'
import { validarId } from '../middlewares/requiereParticipante.js'

const MAXIMO_POR_VIAJE = 100

// Fotos propias de un viaje. Cuelga de /viajes/:viajeId, que ya comprueba que se participa en él.
export const fotosRouter = Router({ mergeParams: true })

// Fotos que se subieron y ya no usa nadie. Se les da un día, por si aún se está guardando el formulario.
const SIN_USAR = `DELETE FROM fotos f WHERE viaje_id = $1 AND created_at < now() - interval '1 day'
  AND NOT EXISTS (SELECT 1 FROM viajes WHERE id = $1 AND foto ->> 'id' = f.id::text)
  AND NOT EXISTS (SELECT 1 FROM actividades WHERE viaje_id = $1 AND foto ->> 'id' = f.id::text)
  AND NOT EXISTS (SELECT 1 FROM alojamientos WHERE viaje_id = $1 AND foto ->> 'id' = f.id::text)`

fotosRouter.post('/', fotoJpeg, async (req, res) => {
  await pool.query(SIN_USAR, [req.params.viajeId])
  const { rows } = await pool.query(
    `INSERT INTO fotos (viaje_id, datos)
     SELECT $1, $2 WHERE (SELECT count(*) FROM fotos WHERE viaje_id = $1) < ${MAXIMO_POR_VIAJE}
     RETURNING id`,
    [req.params.viajeId, req.body],
  )
  if (!rows[0]) throw httpError(400, 'Este viaje ya tiene muchas fotos. Borra alguna para añadir más.')
  res.status(201).json({ foto: rows[0] })
})

fotosRouter.get('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query('SELECT datos FROM fotos WHERE viaje_id = $1 AND id = $2', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw httpError(404, 'Esa foto no existe')
  enviarFoto(res, rows[0].datos)
})
