import jwt from 'jsonwebtoken'
import { config } from '../config.js'

// 'version' es la version_sesion de la cuenta: al cambiar la contraseña, los tokens anteriores dejan de valer.
export function firmarToken(usuariaId, version = 0) {
  return jwt.sign({ v: version }, config.jwtSecret, {
    subject: usuariaId,
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  })
}

// Devuelve { id, version } o lanza un error si el token no es válido o ha caducado.
export function verificarToken(token) {
  const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
  return { id: payload.sub, version: payload.v ?? 0 }
}
