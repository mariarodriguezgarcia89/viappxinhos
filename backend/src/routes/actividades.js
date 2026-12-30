import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaActividad } from '../viajes/esquemas.js'

// La hora sale como 'HH:MM', igual que entra.
const COLUMNAS = "id, fecha, to_char(hora, 'HH24:MI') AS hora, titulo, tipo, lugar, nota, enlace, foto"
// Guardar sin cambiar nada no avisa a nadie. (old y new en RETURNING: PostgreSQL 18.)
const CAMBIADO = "to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at' AS cambiado"

// RF5 y RF6. Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas
// las consultas filtran además por viaje_id: una actividad de otro viaje es como si no existiera.
export const actividadesRouter = Router({ mergeParams: true })

const CAMPOS = ['fecha', 'hora', 'titulo', 'tipo', 'lugar', 'nota', 'enlace', 'foto']
const valores = (datos) => CAMPOS.map((campo) => datos[campo])
const noEncontrada = () => httpError(404, 'Esa actividad no existe')

// Por día y hora; las que no tienen hora, al final del día.
actividadesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM actividades WHERE viaje_id = $1
     ORDER BY actividades.fecha, actividades.hora NULLS LAST, created_at`,
    [req.params.viajeId],
  )
  res.json({ actividades: rows })
})

actividadesRouter.post('/', validar(esquemaActividad), async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO actividades (fecha, hora, titulo, tipo, lugar, nota, enlace, foto, viaje_id, creada_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING ${COLUMNAS}`,
    [...valores(req.body), req.params.viajeId, req.usuariaId],
  )
  await avisar(req, 'actividad_nueva', { id: rows[0].id, detalle: rows[0].titulo })
  res.status(201).json({ actividad: rows[0] })
})

actividadesRouter.put('/:id', validarId('id'), validar(esquemaActividad), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE actividades
     SET fecha = $1, hora = $2, titulo = $3, tipo = $4, lugar = $5, nota = $6, enlace = $7, foto = $8
     WHERE viaje_id = $9 AND id = $10 RETURNING ${COLUMNAS}, ${CAMBIADO}`,
    [...valores(req.body), req.params.viajeId, req.params.id],
  )
  if (!rows[0]) throw noEncontrada()
  const { cambiado, ...actividad } = rows[0]
  if (cambiado) await avisar(req, 'actividad_cambiada', { id: actividad.id, detalle: actividad.titulo })
  res.json({ actividad })
})

actividadesRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query('DELETE FROM actividades WHERE viaje_id = $1 AND id = $2 RETURNING id, titulo', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrada()
  await avisar(req, 'actividad_borrada', { id: rows[0].id, detalle: rows[0].titulo })
  res.status(204).end()
})
