import { randomInt } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaTirada } from '../viajes/esquemas.js'

const SE_GUARDAN = 20

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export function crearRuletaRouter({ maxTiradas = 15 } = {}) {
  const router = Router({ mergeParams: true })

  router.get('/', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT t.id, t.texto, t.entre, t.elegida_id, t.created_at, u.nombre AS autora
       FROM tiradas t LEFT JOIN usuarias u ON u.id = t.autora_id
       WHERE t.viaje_id = $1 ORDER BY t.created_at DESC, t.id LIMIT ${SE_GUARDAN}`,
      [req.params.viajeId],
    )
    res.json({ tiradas: rows })
  })

  // Quién sale lo decide el servidor, y queda apuntado: así no se puede girar a escondidas hasta que
  // salga quien convenga.
  router.post(
    '/',
    rateLimit({
      windowMs: 10 * 60 * 1000,
      limit: maxTiradas,
      keyGenerator: (req) => req.usuariaId,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'La ruleta se ha mareado. Espera unos minutos.' },
    }),
    validar(esquemaTirada),
    async (req, res) => {
      const { viajeId } = req.params
      const { texto, entre } = req.body
      const { rows: juegan } = await pool.query(
        `SELECT u.id, u.nombre FROM participantes p JOIN usuarias u ON u.id = p.usuaria_id
         WHERE p.viaje_id = $1 AND p.usuaria_id = ANY($2::uuid[])`,
        [viajeId, entre],
      )
      if (juegan.length !== entre.length) throw httpError(409, 'Alguien ya no está en el viaje. Vuelve a cargar la página.')
      const elegida = juegan[randomInt(juegan.length)]
      const { rows } = await pool.query(
        `INSERT INTO tiradas (viaje_id, autora_id, elegida_id, texto, entre) VALUES ($1, $2, $3, $4, $5)
         RETURNING id, texto, entre, elegida_id, created_at`,
        [viajeId, req.usuariaId, elegida.id, texto, juegan.length],
      )
      await avisar(req, 'ruleta_girada', { id: rows[0].id, detalle: `a ${elegida.nombre} le toca ${texto}` })
      res.status(201).json({ tirada: rows[0] })
      await pool.query(
        `DELETE FROM tiradas WHERE viaje_id = $1 AND id NOT IN
           (SELECT id FROM tiradas WHERE viaje_id = $1 ORDER BY created_at DESC, id LIMIT ${SE_GUARDAN})`,
        [viajeId],
      )
    },
  )
  return router
}
