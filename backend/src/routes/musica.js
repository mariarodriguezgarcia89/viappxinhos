import { Router } from 'express'
import { pool } from '../db.js'
import { validar } from '../middlewares/validar.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaMusica } from '../viajes/esquemas.js'

// La lista de Spotify del viaje. La pone, la cambia o la quita cualquiera del grupo.
// Cuelga de /viajes/:viajeId, que ya comprueba que se participa.
export const musicaRouter = Router({ mergeParams: true })

musicaRouter.put('/', validar(esquemaMusica), async (req, res) => {
  const { musica } = req.body
  const { rows } = await pool.query(
    `UPDATE viajes SET musica = $2 WHERE id = $1
     RETURNING musica, old.musica->>'url' IS DISTINCT FROM new.musica->>'url' AS cambiada`,
    [req.params.viajeId, musica],
  )
  if (musica && rows[0].cambiada) await avisar(req, 'musica', { detalle: musica.titulo })
  res.json({ musica: rows[0].musica })
})
