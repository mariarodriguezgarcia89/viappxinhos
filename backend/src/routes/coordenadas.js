import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { esquemaCoordenadas } from '../viajes/esquemas.js'

const MAXIMO = 500

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export const coordenadasRouter = Router({ mergeParams: true })

coordenadasRouter.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT texto, lat, lng FROM coordenadas WHERE viaje_id = $1 ORDER BY texto', [
    req.params.viajeId,
  ])
  res.json({ coordenadas: rows })
})

// Lo que alguien coloca a mano manda siempre. Lo que encuentra el buscador solo rellena huecos: si
// dos personas abren el mapa a la vez, no pisa lo que ya haya.
coordenadasRouter.put('/', validar(esquemaCoordenadas), async (req, res) => {
  const { texto, lat, lng, a_mano } = req.body
  const { viajeId } = req.params
  const { rowCount } = await pool.query(
    `INSERT INTO coordenadas (viaje_id, texto, lat, lng)
     SELECT $1::uuid, $2::text, $3, $4
     WHERE (SELECT count(*) FROM coordenadas WHERE viaje_id = $1::uuid) < ${MAXIMO}
        OR EXISTS (SELECT 1 FROM coordenadas WHERE viaje_id = $1::uuid AND texto = $2::text)
     ON CONFLICT (viaje_id, texto) DO ${a_mano ? 'UPDATE SET lat = excluded.lat, lng = excluded.lng' : 'NOTHING'}`,
    [viajeId, texto, lat, lng],
  )
  const { rows } = await pool.query('SELECT texto, lat, lng FROM coordenadas WHERE viaje_id = $1 AND texto = $2', [
    viajeId,
    texto,
  ])
  if (!rowCount && !rows[0]) throw httpError(409, 'Este viaje ya tiene demasiados sitios en el mapa')
  res.json({ sitio: rows[0] })
})
