import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaCerrada, esquemaVotacion, esquemaVoto } from '../viajes/esquemas.js'

// Cada opción lleva los ids de quienes la han votado: entre el grupo no es secreto.
const COLUMNAS = `v.id, v.pregunta, v.varias, v.cerrada,
  (SELECT jsonb_agg(jsonb_build_object('id', o.id, 'texto', o.texto, 'votos',
     (SELECT coalesce(jsonb_agg(usuaria_id ORDER BY created_at, usuaria_id), '[]') FROM votos WHERE opcion_id = o.id)
   ) ORDER BY o.orden)
   FROM opciones o WHERE o.votacion_id = v.id) AS opciones`

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas las consultas
// filtran además por viaje_id: una votación de otro viaje es como si no existiera.
export const votacionesRouter = Router({ mergeParams: true })

const noEncontrada = () => httpError(404, 'Esa votación ya no existe')
const leer = async (viajeId, id) =>
  (await pool.query(`SELECT ${COLUMNAS} FROM votaciones v WHERE v.viaje_id = $1 AND v.id = $2`, [viajeId, id])).rows[0]

votacionesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM votaciones v WHERE v.viaje_id = $1 ORDER BY v.cerrada, v.created_at DESC`,
    [req.params.viajeId],
  )
  res.json({ votaciones: rows })
})

votacionesRouter.post('/', validar(esquemaVotacion), async (req, res) => {
  const { pregunta, varias, opciones } = req.body
  const { rows } = await pool.query(
    `WITH nueva AS (
       INSERT INTO votaciones (viaje_id, pregunta, varias) VALUES ($1, $2, $3) RETURNING id
     ), con_opciones AS (
       INSERT INTO opciones (votacion_id, texto, orden)
       SELECT nueva.id, o.texto, o.orden FROM nueva, unnest($4::text[]) WITH ORDINALITY AS o (texto, orden)
     )
     SELECT id FROM nueva`,
    [req.params.viajeId, pregunta, varias, opciones],
  )
  await avisar(req, 'votacion_nueva', { id: rows[0].id, detalle: pregunta })
  res.status(201).json({ votacion: await leer(req.params.viajeId, rows[0].id) })
})

// Mi voto entero: sustituye al que hubiera, y con una lista vacía se quita.
votacionesRouter.put('/:id/voto', validarId('id'), validar(esquemaVoto), async (req, res) => {
  const { viajeId, id } = req.params
  const { opciones } = req.body
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    // Bloqueada: así no se cierra a la vez ni dos toques seguidos dejan dos votos.
    const { rows } = await cliente.query(
      `SELECT varias, cerrada, ARRAY(SELECT o.id FROM opciones o WHERE o.votacion_id = v.id) AS validas
       FROM votaciones v WHERE viaje_id = $1 AND id = $2 FOR UPDATE`,
      [viajeId, id],
    )
    const votacion = rows[0]
    if (!votacion) throw noEncontrada()
    if (votacion.cerrada) throw httpError(409, 'La votación ya está cerrada')
    if (!opciones.every((opcion) => votacion.validas.includes(opcion))) throw httpError(400, 'Esa opción no existe')
    if (!votacion.varias && opciones.length > 1) throw httpError(400, 'Solo se puede elegir una opción')
    await cliente.query(
      'DELETE FROM votos WHERE usuaria_id = $1 AND opcion_id = ANY($2::uuid[]) AND NOT opcion_id = ANY($3::uuid[])',
      [req.usuariaId, votacion.validas, opciones],
    )
    await cliente.query(
      'INSERT INTO votos (opcion_id, usuaria_id) SELECT unnest($1::uuid[]), $2 ON CONFLICT DO NOTHING',
      [opciones, req.usuariaId],
    )
    await cliente.query('COMMIT')
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
  res.json({ votacion: await leer(viajeId, id) })
})

votacionesRouter.patch('/:id', validarId('id'), validar(esquemaCerrada), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE votaciones SET cerrada = $3 WHERE viaje_id = $1 AND id = $2
     RETURNING id, pregunta, new.cerrada AND NOT old.cerrada AS se_cierra`,
    [req.params.viajeId, req.params.id, req.body.cerrada],
  )
  if (!rows[0]) throw noEncontrada()
  if (rows[0].se_cierra) await avisar(req, 'votacion_cerrada', { id: rows[0].id, detalle: rows[0].pregunta })
  res.json({ votacion: await leer(req.params.viajeId, req.params.id) })
})

votacionesRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query('DELETE FROM votaciones WHERE viaje_id = $1 AND id = $2 RETURNING id, pregunta', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrada()
  await avisar(req, 'votacion_borrada', { id: rows[0].id, detalle: rows[0].pregunta })
  res.status(204).end()
})
