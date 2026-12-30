import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { formulario } from '../middlewares/formulario.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { tipoDeArchivo } from '../viajes/archivo.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaDocumento } from '../viajes/esquemas.js'

const MAXIMO_DOCUMENTOS = 20

const COLUMNAS = 'id, clase, nombre, solo_para IS NOT NULL AS solo_yo'
// Los de otra persona que no los comparte son, a todos los efectos, como si no existieran.
const A_LA_VISTA = 'viaje_id = $1 AND (solo_para IS NULL OR solo_para = $2)'

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje.
export const documentosRouter = Router({ mergeParams: true })

const noEncontrado = () => httpError(404, 'Ese documento no existe')

documentosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM documentos WHERE ${A_LA_VISTA} ORDER BY created_at`,
    [req.params.viajeId, req.usuariaId],
  )
  res.json({ documentos: rows })
})

documentosRouter.post(
  '/',
  formulario('4200kb', 'Falta el documento.'),
  validar(esquemaDocumento),
  async (req, res) => {
    const { archivo } = req.archivos
    if (!archivo) throw httpError(400, 'Falta el documento.')
    const tipo = tipoDeArchivo(archivo)
    if (!tipo) throw httpError(400, 'El documento tiene que ser un PDF o una foto.')
    const { clase, nombre, solo_yo: soloYo } = req.body
    const { rows } = await pool.query(
      `INSERT INTO documentos (viaje_id, solo_para, clase, nombre, tipo, datos)
       SELECT $1, $2, $3, $4, $5, $6 WHERE (SELECT count(*) FROM documentos WHERE viaje_id = $1) < ${MAXIMO_DOCUMENTOS}
       RETURNING ${COLUMNAS}`,
      [req.params.viajeId, soloYo ? req.usuariaId : null, clase, nombre, tipo, archivo],
    )
    if (!rows[0]) throw httpError(400, `Caben ${MAXIMO_DOCUMENTOS} documentos por viaje. Borra alguno para añadir más.`)
    if (!soloYo) await avisar(req, 'documento_nuevo', { id: rows[0].id, detalle: nombre })
    res.status(201).json({ documento: rows[0] })
  },
)

documentosRouter.get('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query(`SELECT tipo, datos FROM documentos WHERE ${A_LA_VISTA} AND id = $3`, [
    req.params.viajeId,
    req.usuariaId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrado()
  res.set('Cache-Control', 'private, no-store').type(rows[0].tipo).send(rows[0].datos)
})

documentosRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rowCount } = await pool.query(`DELETE FROM documentos WHERE ${A_LA_VISTA} AND id = $3`, [
    req.params.viajeId,
    req.usuariaId,
    req.params.id,
  ])
  if (!rowCount) throw noEncontrado()
  res.status(204).end()
})
