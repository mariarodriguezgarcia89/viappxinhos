import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { avisar } from '../viajes/avisar.js'
import { esquemaAlojamiento } from '../viajes/esquemas.js'
import { anadirMantener } from './cancelaciones.js'

// El orden es el de los parámetros de las consultas.
const CAMPOS = [
  'nombre',
  'direccion',
  'enlace_reserva',
  'fecha_entrada',
  'fecha_salida',
  'sitio',
  'reservado_por',
  'numero_reserva',
  'pin',
  'hora_entrada',
  'hora_salida',
  'habitacion',
  'huespedes',
  'desayuno',
  'cancelar_hasta',
  'cancelacion',
  'precio',
  'telefono',
  'nota',
  'foto',
]
// Las horas salen como 'HH:MM', igual que entran.
const COLUMNAS = ['id', 'se_mantiene', ...CAMPOS]
  .map((campo) => (campo.startsWith('hora_') ? `to_char(${campo}, 'HH24:MI') AS ${campo}` : campo))
  .join(', ')
// Si cambia el último día para cancelar, hay que volver a decidir si se mantiene la reserva.
const MANTENER = `se_mantiene = se_mantiene AND cancelar_hasta IS NOT DISTINCT FROM $${CAMPOS.indexOf('cancelar_hasta') + 3}::date`
// Guardar sin cambiar nada no avisa a nadie. (old y new en RETURNING: PostgreSQL 18.)
const CAMBIADO = "to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at' AS cambiado"

// RF7. Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas las
// consultas filtran además por viaje_id: un alojamiento de otro viaje es como si no existiera.
export const alojamientosRouter = Router({ mergeParams: true })
anadirMantener(alojamientosRouter, 'alojamientos', 'nombre')

const valores = (datos) => CAMPOS.map((campo) => datos[campo])
const noEncontrado = () => httpError(404, 'Ese alojamiento no existe')

// Quien figura como que ha reservado tiene que estar en el viaje.
async function comprobarQuienReserva(req, res, next) {
  const { reservado_por } = req.body
  if (!reservado_por) return next()
  const { rows } = await pool.query('SELECT 1 FROM participantes WHERE viaje_id = $1 AND usuaria_id = $2', [
    req.params.viajeId,
    reservado_por,
  ])
  if (rows[0]) return next()
  res.status(400).json({
    error: 'Datos no válidos',
    detalles: [{ campo: 'reservado_por', mensaje: 'Elige a alguien del grupo' }],
  })
}

alojamientosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM alojamientos WHERE viaje_id = $1 ORDER BY alojamientos.fecha_entrada, created_at`,
    [req.params.viajeId],
  )
  res.json({ alojamientos: rows })
})

alojamientosRouter.post('/', validar(esquemaAlojamiento), comprobarQuienReserva, async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO alojamientos (viaje_id, ${CAMPOS.join(', ')})
     VALUES ($1, ${CAMPOS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING ${COLUMNAS}`,
    [req.params.viajeId, ...valores(req.body)],
  )
  await avisar(req, 'alojamiento_nuevo', { id: rows[0].id, detalle: rows[0].nombre })
  res.status(201).json({ alojamiento: rows[0] })
})

alojamientosRouter.put(
  '/:id',
  validarId('id'),
  validar(esquemaAlojamiento),
  comprobarQuienReserva,
  async (req, res) => {
    const { rows } = await pool.query(
      `UPDATE alojamientos SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 3}`).join(', ')}, ${MANTENER}
       WHERE viaje_id = $1 AND id = $2 RETURNING ${COLUMNAS}, ${CAMBIADO}`,
      [req.params.viajeId, req.params.id, ...valores(req.body)],
    )
    if (!rows[0]) throw noEncontrado()
    const { cambiado, ...alojamiento } = rows[0]
    if (cambiado) await avisar(req, 'alojamiento_cambiado', { id: alojamiento.id, detalle: alojamiento.nombre })
    res.json({ alojamiento })
  },
)

alojamientosRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query('DELETE FROM alojamientos WHERE viaje_id = $1 AND id = $2 RETURNING id, nombre', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrado()
  await avisar(req, 'alojamiento_borrado', { id: rows[0].id, detalle: rows[0].nombre })
  res.status(204).end()
})
