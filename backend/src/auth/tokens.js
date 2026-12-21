import jwt from 'jsonwebtoken'
import { config } from '../config.js'

export function firmarToken(usuariaId) {
  return jwt.sign({}, config.jwtSecret, {
    subject: usuariaId,
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  })
}

// Devuelve el id de la usuaria o lanza un error si el token no es válido o ha caducado.
export function verificarToken(token) {
  const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
  return payload.sub
}
