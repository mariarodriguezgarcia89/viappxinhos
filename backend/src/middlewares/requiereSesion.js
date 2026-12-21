import { verificarToken } from '../auth/tokens.js'
import { httpError } from '../httpError.js'

// Exige un JWT válido en la cabecera "Authorization: Bearer <token>".
// Deja el id de la usuaria en req.usuariaId.
export function requiereSesion(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ')
  if (tipo !== 'Bearer' || !token) {
    return next(httpError(401, 'Tienes que iniciar sesión'))
  }
  try {
    req.usuariaId = verificarToken(token)
    next()
  } catch {
    next(httpError(401, 'La sesión no es válida o ha caducado'))
  }
}
