import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { notificar } from '../notificaciones/enviar.js'
import { avisar } from '../viajes/avisar.js'
import { darDeBaja } from '../viajes/baja.js'
import { esquemaAsumir } from '../viajes/esquemas.js'

const nombreDe = async (id) => (await pool.query('SELECT nombre FROM usuarias WHERE id = $1', [id])).rows[0]?.nombre

// Los dos cuelgan de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export const participantesRouter = Router({ mergeParams: true })
export const bajasRouter = Router({ mergeParams: true })

// Salirse, o quitar a alguien si se organiza el viaje.
participantesRouter.delete('/:usuariaId', validarId('usuariaId'), async (req, res) => {
  const { viajeId, usuariaId } = req.params
  const porSuCuenta = usuariaId === req.usuariaId
  if (!porSuCuenta && req.rol !== 'creadora') throw httpError(403, 'Solo puede hacerlo quien organiza el viaje')
  const { relevo } = await darDeBaja(viajeId, usuariaId, { porSuCuenta })
  if (porSuCuenta) {
    await avisar(req, 'baja')
    if (relevo) await avisar(req, 'relevo', { para: relevo })
  } else {
    await avisar(req, 'baja', { id: usuariaId, detalle: await nombreDe(usuariaId) })
    // Ya no ve el viaje, así que no se le puede dejar un aviso dentro
    const { rows } = await pool.query('SELECT nombre FROM viajes WHERE id = $1', [viajeId])
    notificar([usuariaId], {
      titulo: rows[0]?.nombre ?? 'viAppxiños',
      texto: `${await nombreDe(req.usuariaId)} te ha quitado del viaje`,
      ruta: '/',
      etiqueta: `${viajeId}:fuera`,
    })
  }
  res.status(204).end()
})

// El resto se queda con la parte de quien se ha ido en esos gastos.
bajasRouter.post('/:usuariaId/asumir', validarId('usuariaId'), validar(esquemaAsumir), async (req, res) => {
  const { viajeId, usuariaId } = req.params
  const { rows } = await pool.query('SELECT 1 FROM bajas WHERE viaje_id = $1 AND usuaria_id = $2', [viajeId, usuariaId])
  if (!rows[0]) throw httpError(404, 'Esa persona no se ha bajado del viaje')
  // Lo que era solo suyo se queda: no hay entre quién repartirlo
  const { rowCount } = await pool.query(
    `UPDATE gastos SET entre = array_remove(entre, $2)
     WHERE viaje_id = $1 AND id = ANY($3::uuid[]) AND NOT es_pago
       AND $2 = ANY(entre) AND cardinality(array_remove(entre, $2)) > 0`,
    [viajeId, usuariaId, req.body.gastos],
  )
  if (rowCount) await avisar(req, 'parte_asumida', { id: usuariaId, detalle: await nombreDe(usuariaId) })
  res.json({ cambiados: rowCount })
})
