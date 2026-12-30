import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { formulario } from '../middlewares/formulario.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { tipoDeArchivo } from '../viajes/archivo.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaFotoAlbum, esquemaPieAlbum } from '../viajes/esquemas.js'

// Van en la base de datos, que en el plan gratuito tiene 0,5 GB
export const MAXIMO_ALBUM = 200
const MAXIMO_FOTO = 400 * 1024
const MAXIMO_MINI = 80 * 1024

const COLUMNAS = 'id, autora_id, dia, pie'
const NO_VALE = 'Esa foto no se puede guardar. Prueba con otra.'
const noEncontrada = () => httpError(404, 'Esa foto ya no está en el álbum')
const esFoto = (datos, maximo) => tipoDeArchivo(datos) === 'image/jpeg' && datos.length <= maximo

// Las fotos del viaje, de todo el grupo. Cuelga de /viajes/:viajeId, que ya comprueba que se participa.
// Todas las consultas filtran además por viaje_id: una foto de otro viaje es como si no existiera.
export const albumRouter = Router({ mergeParams: true })

albumRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM album WHERE viaje_id = $1 ORDER BY album.dia, created_at, id`,
    [req.params.viajeId],
  )
  res.json({ fotos: rows, maximo: MAXIMO_ALBUM })
})

// De una en una, con su miniatura. Al subir varias, solo suena en los móviles con la última.
albumRouter.post('/', formulario('600kb', NO_VALE), validar(esquemaFotoAlbum), async (req, res) => {
  const { foto, mini } = req.archivos
  if (!esFoto(foto, MAXIMO_FOTO) || !esFoto(mini, MAXIMO_MINI)) throw httpError(400, NO_VALE)
  const { rows } = await pool.query(
    `INSERT INTO album (viaje_id, autora_id, dia, datos, mini)
     SELECT $1, $2, $3, $4, $5 WHERE (SELECT count(*) FROM album WHERE viaje_id = $1) < ${MAXIMO_ALBUM}
     RETURNING ${COLUMNAS}`,
    [req.params.viajeId, req.usuariaId, req.body.dia, foto, mini],
  )
  if (!rows[0]) throw httpError(409, `El álbum está lleno: caben ${MAXIMO_ALBUM} fotos. Borra alguna para añadir más.`)
  await avisar(req, 'foto_album', { id: rows[0].id, suena: req.body.ultima })
  res.status(201).json({ foto: rows[0] })
})

const enviar = (columna) => async (req, res) => {
  const { rows } = await pool.query(`SELECT ${columna} AS datos FROM album WHERE viaje_id = $1 AND id = $2`, [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrada()
  res.set('Cache-Control', 'private, no-store').type('image/jpeg').send(rows[0].datos)
}
albumRouter.get('/:id', validarId('id'), enviar('datos'))
albumRouter.get('/:id/mini', validarId('id'), enviar('mini'))

// El pie y el día los pone quien subió la foto
albumRouter.patch('/:id', validarId('id'), validar(esquemaPieAlbum), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE album SET pie = $4, dia = $5 WHERE viaje_id = $1 AND id = $2 AND autora_id = $3 RETURNING ${COLUMNAS}`,
    [req.params.viajeId, req.params.id, req.usuariaId, req.body.pie, req.body.dia],
  )
  if (!rows[0]) throw noEncontrada()
  res.json({ foto: rows[0] })
})

// La borra quien la subió o quien organiza el viaje
albumRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rowCount } = await pool.query(
    'DELETE FROM album WHERE viaje_id = $1 AND id = $2 AND (autora_id = $3 OR $4)',
    [req.params.viajeId, req.params.id, req.usuariaId, req.rol === 'creadora'],
  )
  if (!rowCount) throw noEncontrada()
  res.status(204).end()
})
