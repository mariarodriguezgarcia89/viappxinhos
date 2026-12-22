import { randomInt } from 'node:crypto'

// Sin 0/O ni 1/I/L, que se confunden al leerlos.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const LARGO = 10

// Código de invitación aleatorio e imposible de adivinar en la práctica (31^10).
export function generarCodigo() {
  return Array.from({ length: LARGO }, () => LETRAS[randomInt(LETRAS.length)]).join('')
}
