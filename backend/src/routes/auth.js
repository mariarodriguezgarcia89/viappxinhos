import { Router } from 'express'
import bcrypt from 'bcrypt'
import { rateLimit } from 'express-rate-limit'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { enviarFoto, fotoJpeg } from '../middlewares/fotoJpeg.js'
import { validar } from '../middlewares/validar.js'
import { requiereSesion } from '../middlewares/requiereSesion.js'
import { borrarCuenta } from '../auth/borrarCuenta.js'
import { avisarDelCambio, cambiar, cifrar, mandarEnlace, restablecer } from '../auth/contrasena.js'
import {
  esquemaAvatar,
  esquemaBorrarCuenta,
  esquemaCambiarContrasena,
  esquemaLogin,
  esquemaNombre,
  esquemaRecuperar,
  esquemaRegistro,
  esquemaRestablecer,
} from '../auth/esquemas.js'
import { huellaDe } from '../auth/personajeReservado.js'
import { firmarToken, renovarToken } from '../auth/tokens.js'
import { hayCorreo } from '../correo.js'
import { logger } from '../logger.js'

// Hash de relleno: si el email no existe se compara igualmente para que el
// tiempo de respuesta no revele qué emails están registrados.
const HASH_RELLENO = await cifrar('relleno-para-igualar-tiempos')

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

export function crearAuthRouter({ maxIntentosLogin = 10, maxRegistros = 10, maxIntentosBorrar = 5, maxRecuperar = 5 } = {}) {
  const router = Router()

  // Para lo que pide la contraseña con la sesión abierta
  const limitarContrasena = () =>
    limitador(maxIntentosBorrar, 15 * 60 * 1000, {
      keyGenerator: (req) => req.usuariaId,
      skipSuccessfulRequests: true,
    })
  // Si no coincide es un 403 y no un 401, porque la sesión sigue siendo válida.
  async function comprobarContrasena(usuariaId, password) {
    const { rows } = await pool.query('SELECT password_hash FROM usuarias WHERE id = $1', [usuariaId])
    if (!rows[0]) throw httpError(401, 'La sesión no es válida o ha caducado')
    if (!(await bcrypt.compare(password, rows[0].password_hash))) throw httpError(403, 'La contraseña no es correcta')
  }
  async function sesionDe({ id, version }, recordada) {
    const { rows } = await pool.query(`SELECT ${COLUMNAS_PUBLICAS} FROM usuarias WHERE id = $1`, [id])
    return { usuaria: rows[0], token: firmarToken(id, version, recordada) }
  }

  // RF1: registro. Si alguien le había dejado hecho el personaje, se le pone.
  router.post(
    '/registro',
    limitador(maxRegistros, 60 * 60 * 1000),
    validar(esquemaRegistro),
    async (req, res, next) => {
      const { nombre, email, password } = req.body
      try {
        const hash = await cifrar(password)
        const { rows } = await pool.query(
          `WITH reservado AS (DELETE FROM personajes_reservados WHERE huella = $4 RETURNING avatar)
           INSERT INTO usuarias (email, password_hash, nombre, privacidad_aceptada_at, avatar)
           VALUES ($1, $2, $3, now(), (SELECT avatar FROM reservado))
           RETURNING ${COLUMNAS_PUBLICAS}`,
          [email, hash, nombre, huellaDe(email)],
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
      const { email, password, recordar } = req.body
      try {
        const { rows } = await pool.query(
          `SELECT ${COLUMNAS_PUBLICAS}, password_hash, version_sesion FROM usuarias WHERE lower(email) = $1`,
          [email],
        )
        const fila = rows[0]
        const coincide = await bcrypt.compare(password, fila?.password_hash ?? HASH_RELLENO)
        if (!fila || !coincide) {
          // Mismo mensaje en ambos casos: no revelar si el email existe.
          return next(httpError(401, 'Email o contraseña incorrectos'))
        }
        // eslint-disable-next-line no-unused-vars
        const { password_hash, version_sesion, ...usuaria } = fila
        res.json({ usuaria, token: firmarToken(usuaria.id, version_sesion, recordar) })
      } catch (err) {
        next(err)
      }
    },
  )

  // Contraseña olvidada: manda un enlace por correo. Contesta siempre lo mismo y antes de buscar la cuenta,
  // para no revelar si el email existe.
  router.post('/recuperar', limitador(maxRecuperar, 60 * 60 * 1000), validar(esquemaRecuperar), (req, res) => {
    if (!hayCorreo) throw httpError(503, 'Ahora mismo no podemos mandar correos. Inténtalo más tarde.')
    res.status(202).json({ enviado: true })
    mandarEnlace(req.body.email).catch((err) => logger.error({ err }, 'No se ha podido preparar un enlace'))
  })

  // Contraseña nueva con el enlace del correo. Deja la sesión iniciada.
  router.post(
    '/restablecer',
    limitador(maxIntentosLogin, 15 * 60 * 1000),
    validar(esquemaRestablecer),
    async (req, res) => {
      const cuenta = await restablecer(req.body.codigo, req.body.password)
      if (!cuenta) throw httpError(410, 'Este enlace ya no vale: ha caducado o ya se ha usado. Pide otro.')
      avisarDelCambio(cuenta.email)
      res.json(await sesionDe(cuenta))
    },
  )

  // Datos de la usuaria con sesión iniciada. La app lo pide al abrirse: si toca, la sesión se renueva.
  router.get('/yo', requiereSesion, async (req, res, next) => {
    try {
      const { rows } = await pool.query(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarias WHERE id = $1`,
        [req.usuariaId],
      )
      if (!rows[0]) return next(httpError(401, 'La sesión no es válida o ha caducado'))
      res.json({ usuaria: rows[0], token: renovarToken(req.sesion) })
    } catch (err) {
      next(err)
    }
  })

  router.patch('/yo', requiereSesion, validar(esquemaNombre), async (req, res) => {
    const { rows } = await pool.query(
      `UPDATE usuarias SET nombre = $1 WHERE id = $2 RETURNING ${COLUMNAS_PUBLICAS}`,
      [req.body.nombre, req.usuariaId],
    )
    if (!rows[0]) throw httpError(401, 'La sesión no es válida o ha caducado')
    res.json({ usuaria: rows[0] })
  })

  // Cambia la contraseña sabiendo la de ahora. Cierra las demás sesiones y devuelve un token nuevo para esta.
  router.put(
    '/yo/contrasena',
    requiereSesion,
    limitarContrasena(),
    validar(esquemaCambiarContrasena),
    async (req, res) => {
      await comprobarContrasena(req.usuariaId, req.body.actual)
      const cuenta = await cambiar(req.usuariaId, req.body.password)
      if (!cuenta) throw httpError(401, 'La sesión no es válida o ha caducado')
      avisarDelCambio(cuenta.email)
      res.json(await sesionDe(cuenta, req.sesion.recordada))
    },
  )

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
  router.delete(
    '/yo',
    requiereSesion,
    limitarContrasena(),
    validar(esquemaBorrarCuenta),
    async (req, res) => {
      await comprobarContrasena(req.usuariaId, req.body.password)
      await borrarCuenta(req.usuariaId)
      res.status(204).end()
    },
  )

  return router
}
