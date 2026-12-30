import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { validar } from '../middlewares/validar.js'
import { notificar } from '../notificaciones/enviar.js'
import { ESTADO_DE_HOY } from './estado.js'
import { esquemaGrito } from '../viajes/esquemas.js'

const CADUCAN = "interval '7 days'"
const MAXIMO = 5 // los que se ven de golpe al volver después de unos días

// Soltar un grito. Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export function crearGritosDelViajeRouter({ maxGritos = 10 } = {}) {
  const router = Router({ mergeParams: true })
  router.post(
    '/',
    // Cada uno suena en el móvil de todo el grupo
    rateLimit({
      windowMs: 10 * 60 * 1000,
      limit: maxGritos,
      keyGenerator: (req) => req.usuariaId,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Te vas a quedar sin voz. Espera unos minutos.' },
    }),
    validar(esquemaGrito),
    async (req, res) => {
      const { viajeId } = req.params
      const { texto } = req.body
      const { rows } = await pool.query(
        `WITH destinatarias AS (
           SELECT usuaria_id FROM participantes WHERE viaje_id = $1 AND usuaria_id <> $2
         ), nuevo AS (
           INSERT INTO gritos (viaje_id, autora_id, texto)
           SELECT $1, $2, $3 WHERE EXISTS (SELECT 1 FROM destinatarias) RETURNING id
         ), pendientes AS (
           INSERT INTO gritos_pendientes (grito_id, usuaria_id) SELECT nuevo.id, usuaria_id FROM nuevo, destinatarias
         )
         SELECT nuevo.id, v.nombre AS viaje, u.nombre AS autora, ARRAY(SELECT usuaria_id FROM destinatarias) AS para
         FROM nuevo, viajes v, usuarias u WHERE v.id = $1 AND u.id = $2`,
        [viajeId, req.usuariaId, texto],
      )
      if (!rows[0]) throw httpError(409, 'Todavía no hay nadie más en el viaje que pueda oírte')
      const { id, viaje, autora, para } = rows[0]
      res.status(201).json({ grito: { id, texto } })
      notificar(para, { titulo: `${autora} pega un grito`, texto: `«${texto}» · ${viaje}`, ruta: '/', etiqueta: `grito:${id}` })
      await pool.query(`DELETE FROM gritos WHERE created_at < now() - ${CADUCAN}`)
    },
  )
  return router
}

// Los que me quedan por ver, de todos mis viajes.
export const gritosRouter = Router()
gritosRouter.use(requiereSesion)

gritosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT g.id, g.texto, v.nombre AS viaje, jsonb_build_object('id', u.id, 'nombre', u.nombre, 'avatar', u.avatar,
              'estado', (SELECT p.estado FROM (SELECT ${ESTADO_DE_HOY} FROM participantes p
                         WHERE p.viaje_id = g.viaje_id AND p.usuaria_id = u.id) p)) AS autora
     FROM gritos_pendientes p
     JOIN gritos g ON g.id = p.grito_id
     JOIN viajes v ON v.id = g.viaje_id
     JOIN usuarias u ON u.id = g.autora_id
     WHERE p.usuaria_id = $1 AND g.created_at > now() - ${CADUCAN}
     ORDER BY g.created_at DESC, g.id DESC LIMIT ${MAXIMO}`,
    [req.usuariaId],
  )
  res.json({ gritos: rows.reverse() })
})

// Da por visto ese y los anteriores: los que no han cabido en la lista no vuelven a salir.
gritosRouter.post('/:id/visto', validarId('id'), async (req, res) => {
  const { rows } = await pool.query(
    `DELETE FROM gritos_pendientes p USING gritos g, gritos este
     WHERE p.usuaria_id = $1 AND g.id = p.grito_id AND este.id = $2 AND (g.created_at, g.id) <= (este.created_at, este.id)
       AND EXISTS (SELECT 1 FROM gritos_pendientes WHERE grito_id = $2 AND usuaria_id = $1)
     RETURNING p.grito_id`,
    [req.usuariaId, req.params.id],
  )
  res.status(204).end()
  await pool.query(
    'DELETE FROM gritos g WHERE id = ANY($1::uuid[]) AND NOT EXISTS (SELECT 1 FROM gritos_pendientes WHERE grito_id = g.id)',
    [rows.map(({ grito_id: id }) => id)],
  )
})
