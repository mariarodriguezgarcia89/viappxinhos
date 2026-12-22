import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validar } from '../middlewares/validar.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { requiereCreadora, requiereParticipante } from '../middlewares/requiereParticipante.js'
import { esquemaCodigo, esquemaViaje } from '../viajes/esquemas.js'
import { generarCodigo } from '../viajes/codigo.js'
import { actividadesRouter } from './actividades.js'
import { alojamientosRouter } from './alojamientos.js'
import { equipajeRouter } from './equipaje.js'

const COLUMNAS = 'id, nombre, destino, fecha_inicio, fecha_fin'

// Clave foránea rota: la cuenta del token ya no existe.
const sinCuenta = (err) => (err.code === '23503' ? httpError(401, 'La sesión no es válida o ha caducado') : err)

// Express 5 pasa solo al middleware de errores lo que lance una función async.
export function crearViajesRouter({ maxIntentosCodigo = 20 } = {}) {
  const router = Router()
  router.use(requiereSesion)

  // Mis viajes: primero los que vienen (el más cercano arriba) y luego los pasados
  router.get('/', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT v.id, v.nombre, v.destino, v.fecha_inicio, v.fecha_fin,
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
    const { nombre, destino, fecha_inicio, fecha_fin } = req.body
    try {
      const { rows } = await pool.query(
        `WITH nuevo AS (
           INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, codigo_invitacion, creada_por)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING ${COLUMNAS}
         ), alta AS (
           INSERT INTO participantes (viaje_id, usuaria_id, rol) SELECT id, $6, 'creadora' FROM nuevo
         )
         SELECT * FROM nuevo`,
        [nombre, destino, fecha_inicio, fecha_fin, generarCodigo(), req.usuariaId],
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
      try {
        // Si ya participaba, se queda como estaba.
        await pool.query(
          'INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [viaje.id, req.usuariaId],
        )
      } catch (err) {
        throw sinCuenta(err)
      }
      res.json({ viaje })
    },
  )

  // Un viaje con su gente. El código de invitación solo lo ve quien lo creó.
  router.get('/:viajeId', requiereParticipante, async (req, res) => {
    const [viajes, participantes] = await Promise.all([
      pool.query(`SELECT ${COLUMNAS}, codigo_invitacion FROM viajes WHERE id = $1`, [req.params.viajeId]),
      pool.query(
        `SELECT u.id, u.nombre, u.avatar, p.rol
         FROM participantes p JOIN usuarias u ON u.id = p.usuaria_id
         WHERE p.viaje_id = $1
         ORDER BY p.rol, p.unida_at`,
        [req.params.viajeId],
      ),
    ])
    const { codigo_invitacion, ...viaje } = viajes.rows[0]
    if (req.rol === 'creadora') viaje.codigo_invitacion = codigo_invitacion
    res.json({ viaje: { ...viaje, rol: req.rol, participantes: participantes.rows } })
  })

  router.put('/:viajeId', requiereParticipante, validar(esquemaViaje), async (req, res) => {
    const { nombre, destino, fecha_inicio, fecha_fin } = req.body
    const { rows } = await pool.query(
      `UPDATE viajes SET nombre = $1, destino = $2, fecha_inicio = $3, fecha_fin = $4
       WHERE id = $5 RETURNING ${COLUMNAS}`,
      [nombre, destino, fecha_inicio, fecha_fin, req.params.viajeId],
    )
    res.json({ viaje: rows[0] })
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
  router.use('/:viajeId/alojamientos', requiereParticipante, alojamientosRouter)
  router.use('/:viajeId/equipaje', requiereParticipante, equipajeRouter)

  return router
}
