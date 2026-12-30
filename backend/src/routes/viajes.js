import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { requiereCreadora, requiereParticipante } from '../middlewares/requiereParticipante.js'
import { esquemaCodigo, esquemaViaje } from '../viajes/esquemas.js'
import { avisar } from '../viajes/avisar.js'
import { generarCodigo } from '../viajes/codigo.js'
import { notificar } from '../notificaciones/enviar.js'
import { actividadesRouter } from './actividades.js'
import { albumRouter } from './album.js'
import { alojamientosRouter } from './alojamientos.js'
import { bajasRouter, participantesRouter } from './bajas.js'
import { documentosRouter } from './documentos.js'
import { fotosRouter } from './fotos.js'
import { gastosRouter } from './gastos.js'
import { crearGritosDelViajeRouter } from './gritos.js'
import { coordenadasRouter } from './coordenadas.js'
import { musicaRouter } from './musica.js'
import { premiosRouter } from './premios.js'
import { crearRuletaRouter } from './ruleta.js'
import { ESTADO_DE_HOY, estadoRouter } from './estado.js'
import { equipajeRouter, tareasRouter } from './listas.js'
import { transportesRouter } from './transportes.js'
import { votacionesRouter } from './votaciones.js'

const COLUMNAS = 'id, nombre, destino, fecha_inicio, fecha_fin, foto'

// Clave foránea rota: la cuenta del token ya no existe.
const sinCuenta = (err) => (err.code === '23503' ? httpError(401, 'La sesión no es válida o ha caducado') : err)

// Express 5 pasa solo al middleware de errores lo que lance una función async.
export function crearViajesRouter({ maxIntentosCodigo = 20, maxGritos, maxTiradas } = {}) {
  const router = Router()
  router.use(requiereSesion)

  // Mis viajes: primero los que vienen (el más cercano arriba) y luego los pasados
  router.get('/', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT v.id, v.nombre, v.destino, v.fecha_inicio, v.fecha_fin, v.foto,
              (SELECT count(*)::int FROM participantes WHERE viaje_id = v.id) AS participantes
       FROM viajes v
       JOIN participantes p ON p.viaje_id = v.id AND p.usuaria_id = $1
       ORDER BY v.fecha_fin < CURRENT_DATE,
                CASE WHEN v.fecha_fin >= CURRENT_DATE THEN v.fecha_inicio END,
                v.fecha_inicio DESC`,
      [req.usuariaId],
    )
    res.json({ viajes: rows })
  })

  // RF2: crear viaje. Viaje y creadora se guardan en la misma sentencia: o los dos o ninguno.
  router.post('/', validar(esquemaViaje), async (req, res) => {
    const { nombre, destino, fecha_inicio, fecha_fin, foto } = req.body
    try {
      const { rows } = await pool.query(
        `WITH nuevo AS (
           INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, codigo_invitacion, creada_por, foto)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING ${COLUMNAS}
         ), alta AS (
           INSERT INTO participantes (viaje_id, usuaria_id, rol) SELECT id, $6, 'creadora' FROM nuevo
         )
         SELECT * FROM nuevo`,
        [nombre, destino, fecha_inicio, fecha_fin, generarCodigo(), req.usuariaId, foto],
      )
      res.status(201).json({ viaje: rows[0] })
    } catch (err) {
      throw sinCuenta(err)
    }
  })

  // RF3: unirse con un código. Solo cuentan los intentos fallidos, para que no se puedan probar códigos.
  router.post(
    '/unirse',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: maxIntentosCodigo,
      keyGenerator: (req) => req.usuariaId,
      skipSuccessfulRequests: true,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Demasiados intentos. Espera unos minutos y vuelve a probar.' },
    }),
    validar(esquemaCodigo),
    async (req, res) => {
      const { rows } = await pool.query(
        `SELECT ${COLUMNAS} FROM viajes WHERE codigo_invitacion = $1`,
        [req.body.codigo],
      )
      const viaje = rows[0]
      if (!viaje) throw httpError(404, 'Ese código no existe o ya no sirve. Pide uno nuevo.')
      let alta
      try {
        // Si ya participaba, se queda como estaba.
        alta = await pool.query(
          `WITH vuelve AS (DELETE FROM bajas WHERE viaje_id = $1 AND usuaria_id = $2)
           INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [viaje.id, req.usuariaId],
        )
      } catch (err) {
        throw sinCuenta(err)
      }
      if (alta.rowCount) await avisar({ params: { viajeId: viaje.id }, usuariaId: req.usuariaId }, 'union')
      res.json({ viaje })
    },
  )

  // Un viaje con su gente y quien se ha bajado. El código de invitación solo lo ve quien lo creó.
  router.get('/:viajeId', requiereParticipante, async (req, res) => {
    const [viajes, participantes, bajas] = await Promise.all([
      pool.query(`SELECT ${COLUMNAS}, musica, codigo_invitacion FROM viajes WHERE id = $1`, [req.params.viajeId]),
      pool.query(
        `SELECT u.id, u.nombre, u.avatar, p.rol, ${ESTADO_DE_HOY}
         FROM participantes p JOIN usuarias u ON u.id = p.usuaria_id
         WHERE p.viaje_id = $1
         ORDER BY p.rol, p.unida_at`,
        [req.params.viajeId],
      ),
      pool.query(
        `SELECT u.id, u.nombre, u.avatar, b.transportes
         FROM bajas b JOIN usuarias u ON u.id = b.usuaria_id
         WHERE b.viaje_id = $1 ORDER BY b.created_at`,
        [req.params.viajeId],
      ),
    ])
    const { codigo_invitacion, ...viaje } = viajes.rows[0]
    if (req.rol === 'creadora') viaje.codigo_invitacion = codigo_invitacion
    res.json({ viaje: { ...viaje, rol: req.rol, participantes: participantes.rows, bajas: bajas.rows } })
  })

  router.put('/:viajeId', requiereParticipante, validar(esquemaViaje), async (req, res) => {
    const { nombre, destino, fecha_inicio, fecha_fin, foto } = req.body
    const { rows } = await pool.query(
      `UPDATE viajes SET nombre = $1, destino = $2, fecha_inicio = $3, fecha_fin = $4, foto = $5
       WHERE id = $6
       RETURNING ${COLUMNAS}, to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at' AS cambiado`,
      [nombre, destino, fecha_inicio, fecha_fin, foto, req.params.viajeId],
    )
    const { cambiado, ...viaje } = rows[0]
    if (cambiado) await avisar(req, 'viaje')
    res.json({ viaje })
  })

  // Se borra entero, para todo el grupo. Al resto se le dice en el móvil: dentro de la app ya no hay dónde.
  router.delete('/:viajeId', requiereParticipante, requiereCreadora, async (req, res) => {
    const { viajeId } = req.params
    const { rows: resto } = await pool.query(
      'SELECT usuaria_id FROM participantes WHERE viaje_id = $1 AND usuaria_id <> $2',
      [viajeId, req.usuariaId],
    )
    const { rows } = await pool.query(
      'DELETE FROM viajes WHERE id = $1 RETURNING nombre, (SELECT nombre FROM usuarias WHERE id = $2) AS autora',
      [viajeId, req.usuariaId],
    )
    if (rows[0]) {
      notificar(
        resto.map(({ usuaria_id }) => usuaria_id),
        { titulo: rows[0].nombre, texto: `${rows[0].autora} ha borrado el viaje`, ruta: '/', etiqueta: `${viajeId}:fuera` },
      )
    }
    res.status(204).end()
  })

  // RF3: código nuevo. El anterior deja de servir.
  router.post('/:viajeId/codigo', requiereParticipante, requiereCreadora, async (req, res) => {
    const { rows } = await pool.query(
      'UPDATE viajes SET codigo_invitacion = $1 WHERE id = $2 RETURNING codigo_invitacion',
      [generarCodigo(), req.params.viajeId],
    )
    res.json(rows[0])
  })

  router.use('/:viajeId/actividades', requiereParticipante, actividadesRouter)
  router.use('/:viajeId/album', requiereParticipante, albumRouter)
  router.use('/:viajeId/alojamientos', requiereParticipante, alojamientosRouter)
  router.use('/:viajeId/bajas', requiereParticipante, bajasRouter)
  router.use('/:viajeId/coordenadas', requiereParticipante, coordenadasRouter)
  router.use('/:viajeId/documentos', requiereParticipante, documentosRouter)
  router.use('/:viajeId/equipaje', requiereParticipante, equipajeRouter)
  router.use('/:viajeId/estado', requiereParticipante, estadoRouter)
  router.use('/:viajeId/gastos', requiereParticipante, gastosRouter)
  router.use('/:viajeId/gritos', requiereParticipante, crearGritosDelViajeRouter({ maxGritos }))
  router.use('/:viajeId/musica', requiereParticipante, musicaRouter)
  router.use('/:viajeId/participantes', requiereParticipante, participantesRouter)
  router.use('/:viajeId/premios', requiereParticipante, premiosRouter)
  router.use('/:viajeId/ruleta', requiereParticipante, crearRuletaRouter({ maxTiradas }))
  router.use('/:viajeId/tareas', requiereParticipante, tareasRouter)
  router.use('/:viajeId/votaciones', requiereParticipante, votacionesRouter)
  router.use('/:viajeId/transportes', requiereParticipante, transportesRouter)
  router.use('/:viajeId/fotos', requiereParticipante, fotosRouter)

  return router
}
