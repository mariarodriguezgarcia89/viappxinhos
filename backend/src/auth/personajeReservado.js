import { createHash } from 'node:crypto'

// 'email' llega ya en minúsculas y sin espacios (esquemas.js).
export const huellaDe = (email) => createHash('sha256').update(email).digest('hex')
