import { httpError } from '../httpError.js'
import { pool } from '../db.js'
import { generarCodigo } from './codigo.js'

// Si a un viaje le falta quien lo organiza, pasa a quien lleve más tiempo. Devuelve los relevos.
export async function pasarOrganizacion(cliente, viajes) {
  const { rows } = await cliente.query(
    `UPDATE participantes p SET rol = 'creadora'
     FROM (SELECT DISTINCT ON (viaje_id) viaje_id, usuaria_id FROM participantes
           WHERE viaje_id = ANY($1) ORDER BY viaje_id, rol, unida_at, usuaria_id) heredera
     WHERE p.viaje_id = heredera.viaje_id AND p.usuaria_id = heredera.usuaria_id AND p.rol <> 'creadora'
     RETURNING p.viaje_id, p.usuaria_id`,
    [viajes],
  )
  return rows
}

// Saca a alguien de un viaje, todo o nada. Los gastos y las reservas se quedan como están: qué se hace
// con ellos lo decide el grupo. 'porSuCuenta' es si se va o si le quita quien organiza:
// - si se va, se borran sus billetes y sus documentos privados;
// - si le quitan, no se borra nada suyo, por si ha sido un error y vuelve; pero el código de
//   invitación cambia, para que no pueda volver sin que se lo pasen.
// Devuelve quién organiza ahora, si ha cambiado.
export async function darDeBaja(viajeId, usuariaId, { porSuCuenta }) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    // Con el viaje bloqueado nadie más entra ni sale a la vez
    await cliente.query('SELECT 1 FROM viajes WHERE id = $1 FOR UPDATE', [viajeId])
    const { rows: gente } = await cliente.query('SELECT usuaria_id FROM participantes WHERE viaje_id = $1', [viajeId])
    if (!gente.some(({ usuaria_id }) => usuaria_id === usuariaId)) throw httpError(404, 'Ya no está en el viaje')
    if (gente.length === 1) throw httpError(409, 'No queda nadie más en el viaje. Si ya no lo quieres, bórralo.')

    const { rows: iba } = await cliente.query(
      `UPDATE transportes SET viajeros = array_remove(viajeros, $2)
       WHERE viaje_id = $1 AND $2 = ANY(viajeros) RETURNING id`,
      [viajeId, usuariaId],
    )
    await cliente.query(
      `INSERT INTO bajas (viaje_id, usuaria_id, transportes) VALUES ($1, $2, $3)
       ON CONFLICT (viaje_id, usuaria_id) DO UPDATE SET transportes = excluded.transportes, created_at = now()`,
      [viajeId, usuariaId, iba.map(({ id }) => id)],
    )
    const deAqui = [viajeId, usuariaId]
    await cliente.query('UPDATE tareas SET responsable = NULL WHERE viaje_id = $1 AND responsable = $2', deAqui)
    await cliente.query('UPDATE equipaje_items SET responsable = NULL WHERE viaje_id = $1 AND responsable = $2', deAqui)
    // En lo que sigue abierto ya no cuenta su voto; lo que se decidió, decidido está
    await cliente.query(
      `DELETE FROM votos USING opciones o, votaciones v
       WHERE votos.opcion_id = o.id AND o.votacion_id = v.id AND NOT v.cerrada
         AND v.viaje_id = $1 AND votos.usuaria_id = $2`,
      deAqui,
    )
    await cliente.query(
      `DELETE FROM gritos_pendientes p USING gritos g
       WHERE p.grito_id = g.id AND g.viaje_id = $1 AND p.usuaria_id = $2`,
      deAqui,
    )
    await cliente.query('DELETE FROM avisos WHERE viaje_id = $1 AND usuaria_id = $2', deAqui)
    if (porSuCuenta) {
      await cliente.query('DELETE FROM documentos WHERE viaje_id = $1 AND solo_para = $2', deAqui)
      await cliente.query(
        'DELETE FROM billetes b USING transportes t WHERE b.transporte_id = t.id AND t.viaje_id = $1 AND b.de = $2',
        deAqui,
      )
    } else {
      await cliente.query('UPDATE viajes SET codigo_invitacion = $2 WHERE id = $1', [viajeId, generarCodigo()])
    }
    // Se lleva por delante cómo iba hoy y los votos de los premios
    await cliente.query('DELETE FROM participantes WHERE viaje_id = $1 AND usuaria_id = $2', deAqui)
    const [relevo] = await pasarOrganizacion(cliente, [viajeId])
    await cliente.query('COMMIT')
    return { relevo: relevo?.usuaria_id ?? null }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// ¿Están todas esas personas en el viaje, o lo estuvieron? Quien se bajó puede seguir figurando en una
// reserva o en un gasto.
export async function sonDelViaje(viajeId, personas) {
  const distintas = [...new Set(personas)]
  const { rows } = await pool.query(
    `SELECT count(*)::int AS cuantas FROM (
       SELECT usuaria_id FROM participantes WHERE viaje_id = $1
       UNION SELECT usuaria_id FROM bajas WHERE viaje_id = $1
     ) gente WHERE usuaria_id = ANY($2::uuid[])`,
    [viajeId, distintas],
  )
  return rows[0].cuantas === distintas.length
}
