import { z } from 'zod'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'

const esUuid = (valor) => z.uuid().safeParse(valor).success

// Un id mal escrito es un 404, no un error de la base de datos.
export function validarId(nombre) {
  return (req, res, next) => (esUuid(req.params[nombre]) ? next() : next(httpError(404, 'No encontrado')))
}

// RF4: solo pasa quien participa en el viaje de la ruta. Deja su rol en req.rol.
// Si no participa responde 404, igual que si no existiera, para no revelar viajes ajenos.
export async function requiereParticipante(req, res, next) {
  const noEncontrado = () => next(httpError(404, 'Ese viaje no existe o no participas en él'))
  if (!esUuid(req.params.viajeId)) return noEncontrado()
  const { rows } = await pool.query(
    'SELECT rol FROM participantes WHERE viaje_id = $1 AND usuaria_id = $2',
    [req.params.viajeId, req.usuariaId],
  )
  if (!rows[0]) return noEncontrado()
  req.rol = rows[0].rol
  next()
}

// Va siempre después de requiereParticipante.
export function requiereCreadora(req, res, next) {
  if (req.rol !== 'creadora') return next(httpError(403, 'Solo puede hacerlo quien creó el viaje'))
  next()
}
