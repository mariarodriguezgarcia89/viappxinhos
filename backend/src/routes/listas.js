import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaElemento, esquemaResponsable, esquemaRetoque } from '../viajes/esquemas.js'

const COLUMNAS = 'id, texto, hecho, responsable'

// Listas para marcar, con quién se encarga de cada cosa. El acceso al viaje ya está comprobado y todo
// filtra por viaje_id. 'tabla' la pone el código, nunca la petición. 'avisos' son los tipos de aviso.
function crearListaRouter({ tabla, clave, avisos }) {
  const router = Router({ mergeParams: true })
  const noEncontrado = () => httpError(404, 'Eso ya no está en la lista')

  router.get('/', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT ${COLUMNAS} FROM ${tabla} WHERE viaje_id = $1 ORDER BY created_at, id`,
      [req.params.viajeId],
    )
    res.json({ [clave]: rows })
  })

  router.post('/', validar(esquemaElemento), async (req, res) => {
    const { rows } = await pool.query(
      `INSERT INTO ${tabla} (texto, viaje_id, creada_por) VALUES ($1, $2, $3) RETURNING ${COLUMNAS}`,
      [req.body.texto, req.params.viajeId, req.usuariaId],
    )
    await avisar(req, avisos.nuevo, { id: rows[0].id, detalle: rows[0].texto })
    res.status(201).json({ elemento: rows[0] })
  })

  // Marcar o corregir el texto (de esto último no se avisa). Se envía el valor final y no "cambiar": si dos
  // personas marcan a la vez, queda marcado.
  router.patch('/:id', validarId('id'), validar(esquemaRetoque), async (req, res) => {
    const { rows } = await pool.query(
      `UPDATE ${tabla} SET hecho = coalesce($1, hecho), texto = coalesce($4, texto)
       WHERE viaje_id = $2 AND id = $3
       RETURNING ${COLUMNAS}, old.hecho <> new.hecho AS cambiado`,
      [req.body.hecho, req.params.viajeId, req.params.id, req.body.texto],
    )
    if (!rows[0]) throw noEncontrado()
    const { cambiado, ...elemento } = rows[0]
    if (cambiado) {
      await avisar(req, elemento.hecho ? avisos.marcado : avisos.desmarcado, {
        id: elemento.id,
        detalle: elemento.texto,
      })
    }
    res.json({ elemento })
  })

  // Quién se encarga, o null para nadie. Solo se avisa a esa persona.
  router.put('/:id/responsable', validarId('id'), validar(esquemaResponsable), async (req, res) => {
    const { responsable } = req.body
    if (responsable) {
      const { rowCount } = await pool.query('SELECT 1 FROM participantes WHERE viaje_id = $1 AND usuaria_id = $2', [
        req.params.viajeId,
        responsable,
      ])
      if (!rowCount) {
        return res.status(400).json({
          error: 'Datos no válidos',
          detalles: [{ campo: 'responsable', mensaje: 'Elige a alguien del grupo' }],
        })
      }
    }
    const { rows } = await pool.query(
      `UPDATE ${tabla} SET responsable = $1 WHERE viaje_id = $2 AND id = $3
       RETURNING ${COLUMNAS}, old.responsable IS DISTINCT FROM new.responsable AS cambiado`,
      [responsable, req.params.viajeId, req.params.id],
    )
    if (!rows[0]) throw noEncontrado()
    const { cambiado, ...elemento } = rows[0]
    if (cambiado && responsable) {
      await avisar(req, avisos.asignado, { id: elemento.id, detalle: elemento.texto, para: responsable })
    }
    res.json({ elemento })
  })

  router.delete('/:id', validarId('id'), async (req, res) => {
    const { rows } = await pool.query(`DELETE FROM ${tabla} WHERE viaje_id = $1 AND id = $2 RETURNING id, texto`, [
      req.params.viajeId,
      req.params.id,
    ])
    if (!rows[0]) throw noEncontrado()
    await avisar(req, avisos.borrado, { id: rows[0].id, detalle: rows[0].texto })
    res.status(204).end()
  })

  return router
}

// RF8
export const equipajeRouter = crearListaRouter({
  tabla: 'equipaje_items',
  clave: 'equipaje',
  avisos: {
    nuevo: 'equipaje_nuevo',
    marcado: 'equipaje_marcado',
    desmarcado: 'equipaje_desmarcado',
    asignado: 'equipaje_asignado',
    borrado: 'equipaje_borrado',
  },
})

export const tareasRouter = crearListaRouter({
  tabla: 'tareas',
  clave: 'tareas',
  avisos: {
    nuevo: 'tarea_nueva',
    marcado: 'tarea_marcada',
    desmarcado: 'tarea_desmarcada',
    asignado: 'tarea_asignada',
    borrado: 'tarea_borrada',
  },
})
