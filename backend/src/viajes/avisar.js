import { pool } from '../db.js'
import { logger } from '../logger.js'
import { notificar } from '../notificaciones/enviar.js'
import { mensajeDe } from '../notificaciones/textos.js'

// Deja un aviso al resto del viaje; nunca a quien ha hecho el cambio. Si ya tenían uno igual sin
// ver, se junta con ese. El id cambia al juntarlos: así, marcar como visto el aviso anterior no se
// lleva por delante lo que acaba de llegar.
// Con 'para' solo se avisa a esa persona. Con 'suena' a false, solo se ve dentro de la app.
// Los que lo merecen llegan también al móvil; la respuesta no espera a que salgan.
// Un fallo aquí no estropea el cambio, que ya está guardado: solo se registra.
export async function avisar(req, tipo, { id, detalle, para, suena = true } = {}) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO avisos (usuaria_id, viaje_id, autora_id, tipo, detalle, elementos)
       SELECT usuaria_id, viaje_id, $2::uuid, $3::text, $4::text, $5::uuid[]
       FROM participantes WHERE viaje_id = $1 AND usuaria_id <> $2::uuid AND ($6::uuid IS NULL OR usuaria_id = $6::uuid)
       ORDER BY usuaria_id
       ON CONFLICT (usuaria_id, viaje_id, autora_id, tipo) DO UPDATE SET
         id = gen_random_uuid(),
         detalle = excluded.detalle,
         created_at = now(),
         elementos = CASE WHEN excluded.elementos <@ avisos.elementos THEN avisos.elementos
                          ELSE avisos.elementos || excluded.elementos END
       RETURNING usuaria_id, viaje_id, autora_id, tipo, detalle, cardinality(elementos) AS cuantos,
         (SELECT nombre FROM viajes WHERE id = avisos.viaje_id) AS viaje,
         (SELECT nombre FROM usuarias WHERE id = avisos.autora_id) AS autora`,
      [req.params.viajeId, req.usuariaId, tipo, detalle ?? null, id ? [id] : [], para ?? null],
    )
    for (const aviso of suena ? rows : []) {
      const mensaje = mensajeDe(aviso)
      if (mensaje) notificar([aviso.usuaria_id], mensaje)
    }
  } catch (err) {
    logger.error({ err, tipo }, 'No se ha podido guardar el aviso')
  }
}
