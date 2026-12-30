// Deja personajes hechos para quien se registre después con esos emails.
// Uso: npm run personajes -- ruta/al/archivo.json
// El archivo es una lista de { nombre, email, avatar } y no va al repositorio. Escribe en la base de datos de
// DATABASE_URL. Se puede repetir: sustituye el personaje que hubiera para ese email.
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { esquemaAvatar, esquemaRecuperar } from '../src/auth/esquemas.js'
import { huellaDe } from '../src/auth/personajeReservado.js'
import { pool } from '../src/db.js'

const esquema = z.array(z.object({ nombre: z.string(), email: z.string(), avatar: esquemaAvatar.partial() }))

try {
  const [, , ruta] = process.argv
  if (!ruta) throw new Error('Di qué archivo hay que leer.')
  for (const { nombre, email: escrito, avatar } of esquema.parse(JSON.parse(await readFile(ruta, 'utf8')))) {
    if (!escrito.trim()) {
      console.log(`${nombre}: sin email, se deja para otra vez`)
      continue
    }
    const { email } = esquemaRecuperar.parse({ email: escrito })
    const { rowCount } = await pool.query('SELECT 1 FROM usuarias WHERE lower(email) = $1', [email])
    if (rowCount) {
      console.log(`${nombre}: ya tiene cuenta, no se toca su personaje`)
      continue
    }
    await pool.query(
      `INSERT INTO personajes_reservados (huella, avatar) VALUES ($1, $2)
       ON CONFLICT (huella) DO UPDATE SET avatar = excluded.avatar`,
      [huellaDe(email), avatar],
    )
    console.log(`${nombre}: listo`)
  }
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
