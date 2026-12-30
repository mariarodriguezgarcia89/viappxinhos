import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { avisar } from '../viajes/avisar.js'
import { PREMIOS, esquemaVotoPremio } from '../viajes/esquemas.js'

// Se vota desde el último día del viaje. Con la hora más adelantada del mundo: donde estén, ya es hoy.
export const SE_VOTA = "fecha_fin <= (now() AT TIME ZONE 'Pacific/Kiritimati')::date"

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export const premiosRouter = Router({ mergeParams: true })

// El voto es secreto: solo se ven los propios y quién ha terminado de votar. Al abrir los sobres, quién
// gana cada premio y con cuántos votos, pero nunca de quién son.
async function leer(viajeId, usuariaId) {
  const { rows } = await pool.query(
    `SELECT ${SE_VOTA} AS se_vota, premios_abiertos_at IS NOT NULL AS abiertos,
       (SELECT coalesce(jsonb_object_agg(premio, votada_id), '{}') FROM votos_premios
        WHERE viaje_id = v.id AND usuaria_id = $2) AS votos,
       ARRAY(SELECT usuaria_id FROM votos_premios WHERE viaje_id = v.id
             GROUP BY usuaria_id HAVING count(*) = ${PREMIOS.length} ORDER BY usuaria_id) AS han_votado,
       CASE WHEN premios_abiertos_at IS NOT NULL THEN
         (SELECT coalesce(jsonb_object_agg(premio, jsonb_build_object('ganan', ganan, 'votos', votos)), '{}') FROM (
            SELECT premio, votos, jsonb_agg(votada_id ORDER BY votada_id) AS ganan FROM (
              SELECT premio, votada_id, count(*) AS votos, rank() OVER (PARTITION BY premio ORDER BY count(*) DESC) AS puesto
              FROM votos_premios WHERE viaje_id = v.id GROUP BY premio, votada_id
            ) recuento WHERE puesto = 1 GROUP BY premio, votos
          ) primeros)
       END AS resultados
     FROM viajes v WHERE id = $1`,
    [viajeId, usuariaId],
  )
  return rows[0]
}

premiosRouter.get('/', async (req, res) => {
  res.json({ premios: await leer(req.params.viajeId, req.usuariaId) })
})

premiosRouter.put('/:premio/voto', validar(esquemaVotoPremio), async (req, res) => {
  const { viajeId, premio } = req.params
  const { votada } = req.body
  if (!PREMIOS.includes(premio)) throw httpError(404, 'Ese premio no existe')
  const { rows } = await pool.query(
    'SELECT 1 FROM participantes WHERE viaje_id = $1 AND usuaria_id = $2',
    [viajeId, votada],
  )
  if (!rows[0]) throw httpError(400, 'Esa persona no está en el viaje')
  // Bloquea el viaje mientras se guarda: así no entra un voto con los sobres ya abiertos.
  const { rowCount } = await pool.query(
    `WITH abierto AS (
       SELECT id FROM viajes WHERE id = $1 AND ${SE_VOTA} AND premios_abiertos_at IS NULL FOR SHARE
     )
     INSERT INTO votos_premios (viaje_id, premio, usuaria_id, votada_id) SELECT id, $2, $3, $4 FROM abierto
     ON CONFLICT (viaje_id, premio, usuaria_id) DO UPDATE SET votada_id = excluded.votada_id`,
    [viajeId, premio, req.usuariaId, votada],
  )
  if (!rowCount) throw httpError(409, 'Ahora no se puede votar: o no ha terminado el viaje o ya hay premios')
  res.status(204).end()
})

// Los abre cualquiera cuando ha votado todo el grupo. Si falta alguien, solo quien creó el viaje.
premiosRouter.post('/abrir', async (req, res) => {
  const { viajeId } = req.params
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query(
      `SELECT ${SE_VOTA} AS se_vota, premios_abiertos_at IS NOT NULL AS abiertos FROM viajes WHERE id = $1 FOR UPDATE`,
      [viajeId],
    )
    if (!rows[0].abiertos) {
      const { rows: votos } = await cliente.query(
        `SELECT count(*) FILTER (WHERE votos > 0)::int AS alguien, count(*) FILTER (WHERE votos < $2)::int AS faltan
         FROM (SELECT (SELECT count(*) FROM votos_premios v WHERE v.viaje_id = p.viaje_id AND v.usuaria_id = p.usuaria_id) AS votos
               FROM participantes p WHERE p.viaje_id = $1) cada`,
        [viajeId, PREMIOS.length],
      )
      if (!rows[0].se_vota || !votos[0].alguien) throw httpError(409, 'Todavía no hay votos que abrir')
      if (votos[0].faltan && req.rol !== 'creadora')
        throw httpError(403, 'Falta gente por votar: hasta entonces solo puede abrirlos quien organiza el viaje')
      await cliente.query('UPDATE viajes SET premios_abiertos_at = now() WHERE id = $1', [viajeId])
    }
    await cliente.query('COMMIT')
    if (!rows[0].abiertos) await avisar(req, 'premios_abiertos')
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
  res.json({ premios: await leer(viajeId, req.usuariaId) })
})
