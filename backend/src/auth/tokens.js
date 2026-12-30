import jwt from 'jsonwebtoken'
import { config } from '../config.js'

const DIA = 24 * 60 * 60
// Recordada en el dispositivo, se renueva sola cada vez que se abre la app: solo caduca tras 90 días sin usarla.
const DURA_RECORDADA = 90 * DIA
const DURA_SIN_RECORDAR = DIA / 2

// 'version' es la version_sesion de la cuenta: al cambiar la contraseña, los tokens anteriores dejan de valer.
export function firmarToken(usuariaId, version = 0, recordada = true) {
  return jwt.sign({ v: version, r: recordada }, config.jwtSecret, {
    subject: usuariaId,
    expiresIn: recordada ? DURA_RECORDADA : DURA_SIN_RECORDAR,
    algorithm: 'HS256',
  })
}

// Devuelve { id, version, recordada, emitido } o lanza un error si el token no es válido o ha caducado.
export function verificarToken(token) {
  const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
  return { id: payload.sub, version: payload.v ?? 0, recordada: payload.r ?? true, emitido: payload.iat }
}

// Un token nuevo para una sesión recordada, como mucho una vez al día. Si no toca, undefined.
export function renovarToken({ id, version, recordada, emitido }) {
  return recordada && Date.now() / 1000 - emitido > DIA ? firmarToken(id, version) : undefined
}
