import { pool } from '../db.js'

// Borra la cuenta y deja en orden sus viajes, todo o nada:
// - los que solo tenía esa persona se borran enteros;
// - los compartidos se quedan para el resto y, si los creó, pasan a quien lleve más tiempo.
export async function borrarCuenta(usuariaId) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    // Bloquea sus viajes, siempre en el mismo orden: así nadie se une ni se va a la vez.
    const { rows } = await cliente.query(
      `SELECT id FROM viajes
       WHERE id IN (SELECT viaje_id FROM participantes WHERE usuaria_id = $1)
       ORDER BY id FOR UPDATE`,
      [usuariaId],
    )
    const viajes = rows.map(({ id }) => id)
    await cliente.query(
      'UPDATE transportes SET viajeros = array_remove(viajeros, $1) WHERE viaje_id = ANY($2) AND $1 = ANY(viajeros)',
      [usuariaId, viajes],
    )
    // Al borrarla desaparece de participantes y creada_por pasa a NULL en lo que añadió.
    await cliente.query('DELETE FROM usuarias WHERE id = $1', [usuariaId])
    await cliente.query(
      `DELETE FROM viajes v WHERE id = ANY($1)
       AND NOT EXISTS (SELECT 1 FROM participantes WHERE viaje_id = v.id)`,
      [viajes],
    )
    await cliente.query(
      `UPDATE participantes p SET rol = 'creadora'
       FROM (SELECT DISTINCT ON (viaje_id) viaje_id, usuaria_id FROM participantes
             WHERE viaje_id = ANY($1) ORDER BY viaje_id, rol, unida_at, usuaria_id) heredera
       WHERE p.viaje_id = heredera.viaje_id AND p.usuaria_id = heredera.usuaria_id AND p.rol <> 'creadora'`,
      [viajes],
    )
    await cliente.query('COMMIT')
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}
