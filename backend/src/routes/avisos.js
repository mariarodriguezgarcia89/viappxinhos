import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { validar } from '../middlewares/validar.js'

const MAXIMO = 100
const esquemaVistos = z.object({ ids: z.array(z.uuid({ error: 'Aviso no válido' })).max(MAXIMO, 'Demasiados avisos') })

// Notificaciones de quien tiene la sesión. Todo filtra por usuaria_id: nadie ve ni toca las de otra persona.
export const avisosRouter = Router()
avisosRouter.use(requiereSesion)

avisosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT a.id, a.tipo, a.detalle, cardinality(a.elementos) AS cuantos, a.created_at,
            a.viaje_id, v.nombre AS viaje, u.nombre AS autora
     FROM avisos a
     JOIN participantes p ON p.viaje_id = a.viaje_id AND p.usuaria_id = a.usuaria_id
     JOIN viajes v ON v.id = a.viaje_id
     JOIN usuarias u ON u.id = a.autora_id
     WHERE a.usuaria_id = $1
     ORDER BY a.created_at DESC, a.id LIMIT ${MAXIMO}`,
    [req.usuariaId],
  )
  res.json({ avisos: rows })
})

// Lo visto se borra: no se guarda un historial de lo que hace cada persona.
avisosRouter.post('/vistos', validar(esquemaVistos), async (req, res) => {
  await pool.query('DELETE FROM avisos WHERE usuaria_id = $1 AND id = ANY($2::uuid[])', [req.usuariaId, req.body.ids])
  res.status(204).end()
})
