import { pool } from '../db.js'
import { verificarToken } from '../auth/tokens.js'
import { httpError } from '../httpError.js'

// Exige un JWT válido y posterior al último cambio de contraseña en la cabecera "Authorization: Bearer <token>".
// Deja el id de la usuaria en req.usuariaId y lo demás del token en req.sesion.
export async function requiereSesion(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ')
  if (tipo !== 'Bearer' || !token) {
    return next(httpError(401, 'Tienes que iniciar sesión'))
  }
  const caducada = httpError(401, 'La sesión no es válida o ha caducado')
  let sesion
  try {
    sesion = verificarToken(token)
  } catch {
    return next(caducada)
  }
  const { rowCount } = await pool.query('SELECT 1 FROM usuarias WHERE id = $1 AND version_sesion = $2', [
    sesion.id,
    sesion.version,
  ])
  if (!rowCount) return next(caducada)
  req.usuariaId = sesion.id
  req.sesion = sesion
  next()
}
