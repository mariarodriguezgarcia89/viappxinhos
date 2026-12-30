import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import { config } from '../config.js'
import { enviarCorreo, hayCorreo } from '../correo.js'
import { pool } from '../db.js'

const COSTE_BCRYPT = 12
export const cifrar = (password) => bcrypt.hash(password, COSTE_BCRYPT)

const huellaDe = (codigo) => createHash('sha256').update(codigo).digest()

// Manda el enlace para poner otra contraseña, si el email tiene cuenta. Vale una hora, una sola vez, y pedir
// otro anula el anterior. No se manda más de uno por minuto a la misma persona.
export async function mandarEnlace(email) {
  const codigo = randomBytes(32).toString('base64url')
  const { rows } = await pool.query(
    `INSERT INTO recuperaciones (usuaria_id, huella, caduca_at)
     SELECT id, $2, now() + interval '1 hour' FROM usuarias WHERE lower(email) = $1
     ON CONFLICT (usuaria_id) DO UPDATE
       SET huella = excluded.huella, caduca_at = excluded.caduca_at, created_at = now()
       WHERE recuperaciones.created_at < now() - interval '1 minute'
     RETURNING usuaria_id, (SELECT u.email FROM usuarias u WHERE u.id = usuaria_id) AS para`,
    [email, huellaDe(codigo)],
  )
  if (!rows[0]) return
  const enviado = await enviarCorreo({
    para: rows[0].para,
    asunto: 'Pon una contraseña nueva',
    parrafos: [
      'Alguien ha pedido cambiar la contraseña de tu cuenta de viAppxiños. Si has sido tú, pulsa aquí:',
      'El enlace vale durante una hora y solo se puede usar una vez.',
      'Si no has sido tú, no hagas nada: tu contraseña sigue siendo la misma.',
    ],
    // Detrás de la almohadilla, para que el código no llegue a los registros de ningún servidor
    boton: { texto: 'Poner otra contraseña', enlace: `${config.webUrl}/restablecer#${codigo}` },
  })
  // Que pueda volver a pedirlo sin esperar
  if (!enviado) await pool.query('DELETE FROM recuperaciones WHERE huella = $1', [huellaDe(codigo)])
}

// Gasta el enlace y pone la contraseña nueva. Devuelve { id, version } o null si el enlace no vale.
export async function restablecer(codigo, password) {
  const huella = huellaDe(codigo)
  const { rowCount } = await pool.query('SELECT 1 FROM recuperaciones WHERE huella = $1 AND caduca_at > now()', [huella])
  if (!rowCount) return null
  const hash = await cifrar(password)
  return enTransaccion(async (cliente) => {
    const { rows } = await cliente.query(
      'DELETE FROM recuperaciones WHERE huella = $1 AND caduca_at > now() RETURNING usuaria_id',
      [huella],
    )
    return rows[0] ? guardar(cliente, rows[0].usuaria_id, hash) : null
  })
}

// Cambia la contraseña de quien ya ha demostrado saber la de ahora.
export async function cambiar(usuariaId, password) {
  const hash = await cifrar(password)
  return enTransaccion((cliente) => guardar(cliente, usuariaId, hash))
}

// Cierra las sesiones de los demás dispositivos, que además dejan de recibir notificaciones, y anula
// cualquier enlace pendiente.
async function guardar(cliente, usuariaId, hash) {
  const { rows } = await cliente.query(
    `UPDATE usuarias SET password_hash = $2, version_sesion = version_sesion + 1 WHERE id = $1
     RETURNING id, email, version_sesion AS version`,
    [usuariaId, hash],
  )
  await cliente.query('DELETE FROM recuperaciones WHERE usuaria_id = $1', [usuariaId])
  await cliente.query('DELETE FROM suscripciones WHERE usuaria_id = $1', [usuariaId])
  return rows[0] ?? null
}

async function enTransaccion(hacer) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await hacer(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// Por si no ha sido quien tenía que ser. No hace falta esperarlo.
export function avisarDelCambio(email) {
  if (!hayCorreo) return
  enviarCorreo({
    para: email,
    asunto: 'Has cambiado tu contraseña',
    parrafos: [
      'La contraseña de tu cuenta de viAppxiños acaba de cambiar. En los demás dispositivos hay que volver a entrar.',
      'Si no has sido tú, pon otra ahora mismo:',
    ],
    boton: { texto: 'Recuperar mi cuenta', enlace: `${config.webUrl}/recuperar` },
  })
}
