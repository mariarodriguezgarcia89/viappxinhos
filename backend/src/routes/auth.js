import { Router } from 'express'
import bcrypt from 'bcrypt'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { enviarFoto, fotoJpeg } from '../middlewares/fotoJpeg.js'
import { validar } from '../middlewares/validar.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { borrarCuenta } from '../auth/borrarCuenta.js'
import { esquemaAvatar, esquemaBorrarCuenta, esquemaLogin, esquemaRegistro } from '../auth/esquemas.js'
import { firmarToken } from '../auth/tokens.js'

const COSTE_BCRYPT = 12
// Hash de relleno: si el email no existe se compara igualmente para que el
// tiempo de respuesta no revele qué emails están registrados.
const HASH_RELLENO = await bcrypt.hash('relleno-para-igualar-tiempos', COSTE_BCRYPT)

const COLUMNAS_PUBLICAS = `id, email, nombre, avatar, created_at,
  (SELECT p.id FROM portadas p WHERE p.usuaria_id = usuarias.id) AS portada`

function limitador(max, ventanaMs, opciones) {
  return rateLimit({
    windowMs: ventanaMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Espera unos minutos y vuelve a probar.' },
    ...opciones,
  })
}

export function crearAuthRouter({ maxIntentosLogin = 10, maxRegistros = 10, maxIntentosBorrar = 5 } = {}) {
  const router = Router()

  // RF1: registro
  router.post(
    '/registro',
    limitador(maxRegistros, 60 * 60 * 1000),
    validar(esquemaRegistro),
    async (req, res, next) => {
      const { nombre, email, password } = req.body
      try {
        const hash = await bcrypt.hash(password, COSTE_BCRYPT)
        const { rows } = await pool.query(
          `INSERT INTO usuarias (email, password_hash, nombre, privacidad_aceptada_at)
           VALUES ($1, $2, $3, now())
           RETURNING ${COLUMNAS_PUBLICAS}`,
          [email, hash, nombre],
        )
        const usuaria = rows[0]
        res.status(201).json({ usuaria, token: firmarToken(usuaria.id) })
      } catch (err) {
        if (err.code === '23505') return next(httpError(409, 'Ya existe una cuenta con ese email'))
        next(err)
      }
    },
  )

  // RF1: inicio de sesión
  router.post(
    '/login',
    limitador(maxIntentosLogin, 15 * 60 * 1000),
    validar(esquemaLogin),
    async (req, res, next) => {
      const { email, password } = req.body
      try {
        const { rows } = await pool.query(
          `SELECT ${COLUMNAS_PUBLICAS}, password_hash FROM usuarias WHERE lower(email) = $1`,
          [email],
        )
        const fila = rows[0]
        const coincide = await bcrypt.compare(password, fila?.password_hash ?? HASH_RELLENO)
        if (!fila || !coincide) {
          // Mismo mensaje en ambos casos: no revelar si el email existe.
          return next(httpError(401, 'Email o contraseña incorrectos'))
        }
        // eslint-disable-next-line no-unused-vars
        const { password_hash, ...usuaria } = fila
        res.json({ usuaria, token: firmarToken(usuaria.id) })
      } catch (err) {
        next(err)
      }
    },
  )

  // Datos de la usuaria con sesión iniciada
  router.get('/yo', requiereSesion, async (req, res, next) => {
    try {
      const { rows } = await pool.query(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarias WHERE id = $1`,
        [req.usuariaId],
      )
      if (!rows[0]) return next(httpError(401, 'La sesión no es válida o ha caducado'))
      res.json({ usuaria: rows[0] })
    } catch (err) {
      next(err)
    }
  })

  // Guarda el personaje de la usuaria con sesión iniciada
  router.put('/yo/avatar', requiereSesion, validar(esquemaAvatar), async (req, res, next) => {
    try {
      const { rows } = await pool.query(
        `UPDATE usuarias SET avatar = $1 WHERE id = $2 RETURNING ${COLUMNAS_PUBLICAS}`,
        [req.body, req.usuariaId],
      )
      if (!rows[0]) return next(httpError(401, 'La sesión no es válida o ha caducado'))
      res.json({ usuaria: rows[0] })
    } catch (err) {
      next(err)
    }
  })

  // Foto de la cabecera del inicio. Cada cual solo puede ver, cambiar y quitar la suya.
  router.put('/yo/portada', requiereSesion, fotoJpeg, async (req, res) => {
    const { rows } = await pool.query(
      `INSERT INTO portadas (usuaria_id, datos) SELECT id, $2 FROM usuarias WHERE id = $1
       ON CONFLICT (usuaria_id) DO UPDATE SET id = gen_random_uuid(), datos = excluded.datos
       RETURNING id`,
      [req.usuariaId, req.body],
    )
    if (!rows[0]) throw httpError(401, 'La sesión no es válida o ha caducado')
    res.json({ portada: rows[0].id })
  })
  router.get('/yo/portada', requiereSesion, async (req, res) => {
    const { rows } = await pool.query('SELECT datos FROM portadas WHERE usuaria_id = $1', [req.usuariaId])
    if (!rows[0]) throw httpError(404, 'No hay ninguna foto')
    enviarFoto(res, rows[0].datos)
  })
  router.delete('/yo/portada', requiereSesion, async (req, res) => {
    await pool.query('DELETE FROM portadas WHERE usuaria_id = $1', [req.usuariaId])
    res.status(204).end()
  })

  // RGPD: borrar la cuenta. Pide la contraseña, por si la sesión está abierta en un móvil ajeno.
  // Si no coincide es un 403 y no un 401, porque la sesión sigue siendo válida.
  router.delete(
    '/yo',
    requiereSesion,
    limitador(maxIntentosBorrar, 15 * 60 * 1000, {
      keyGenerator: (req) => req.usuariaId,
      skipSuccessfulRequests: true,
    }),
    validar(esquemaBorrarCuenta),
    async (req, res) => {
      const { rows } = await pool.query('SELECT password_hash FROM usuarias WHERE id = $1', [req.usuariaId])
      if (!rows[0]) throw httpError(401, 'La sesión no es válida o ha caducado')
      if (!(await bcrypt.compare(req.body.password, rows[0].password_hash))) {
        throw httpError(403, 'La contraseña no es correcta')
      }
      await borrarCuenta(req.usuariaId)
      res.status(204).end()
    },
  )

  return router
}
