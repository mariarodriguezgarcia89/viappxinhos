import express, { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { tipoDeArchivo } from '../viajes/archivo.js'
import { avisar } from '../viajes/avisar.js'
import { sonDelViaje } from '../viajes/baja.js'
import { esquemaTransporte } from '../viajes/esquemas.js'
import { anadirMantener } from './cancelaciones.js'

const MAXIMO_BILLETES = 30

// El orden es el de los parámetros de las consultas.
const CAMPOS = [
  'tipo',
  'origen',
  'destino',
  'fecha_salida',
  'hora_salida',
  'fecha_llegada',
  'hora_llegada',
  'punto_salida',
  'compania',
  'numero',
  'localizador',
  'cancelar_hasta',
  'precio',
  'enlace',
  'nota',
  'reservado_por',
  'viajeros',
]
// Las horas salen como 'HH:MM', igual que entran.
const COLUMNAS = ['id', 'se_mantiene', ...CAMPOS]
  .map((campo) => (campo.startsWith('hora_') ? `to_char(${campo}, 'HH24:MI') AS ${campo}` : campo))
  .join(', ')
const BILLETES = `(SELECT coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'de', b.de) ORDER BY b.created_at), '[]')
  FROM billetes b WHERE b.transporte_id = transportes.id) AS billetes`
// Si cambia el último día para cancelar, hay que volver a decidir si se mantiene la reserva.
const MANTENER = `se_mantiene = se_mantiene AND cancelar_hasta IS NOT DISTINCT FROM $${CAMPOS.indexOf('cancelar_hasta') + 3}::date`
// Guardar sin cambiar nada no avisa a nadie. (old y new en RETURNING: PostgreSQL 18.)
const CAMBIADO = "to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at' AS cambiado"

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas las consultas
// filtran además por viaje_id: un transporte de otro viaje es como si no existiera.
export const transportesRouter = Router({ mergeParams: true })
anadirMantener(transportesRouter, 'transportes', "origen || ' → ' || destino")

const valores = (datos) => CAMPOS.map((campo) => datos[campo])
const noEncontrado = () => httpError(404, 'Ese transporte no existe')
const trayecto = ({ origen, destino }) => `${origen} → ${destino}`

async function estanEnElViaje(viajeId, personas) {
  const distintas = [...new Set(personas)]
  const { rows } = await pool.query(
    'SELECT count(*)::int AS cuantas FROM participantes WHERE viaje_id = $1 AND usuaria_id = ANY($2::uuid[])',
    [viajeId, distintas],
  )
  return rows[0].cuantas === distintas.length
}

// Quienes viajan tienen que estar en el viaje. Quien reservó puede haberse bajado de él.
async function comprobarPersonas(req, res, next) {
  const { viajeId } = req.params
  const { reservado_por, viajeros } = req.body
  const valen = {
    reservado_por: !reservado_por || (await sonDelViaje(viajeId, [reservado_por])),
    viajeros: await estanEnElViaje(viajeId, viajeros),
  }
  for (const [campo, vale] of Object.entries(valen)) {
    if (!vale) {
      return res
        .status(400)
        .json({ error: 'Datos no válidos', detalles: [{ campo, mensaje: 'Elige a gente del grupo' }] })
    }
  }
  next()
}

transportesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS}, ${BILLETES} FROM transportes WHERE viaje_id = $1
     ORDER BY transportes.fecha_salida, transportes.hora_salida NULLS LAST, created_at`,
    [req.params.viajeId],
  )
  res.json({ transportes: rows })
})

transportesRouter.post('/', validar(esquemaTransporte), comprobarPersonas, async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO transportes (viaje_id, ${CAMPOS.join(', ')})
     VALUES ($1, ${CAMPOS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING ${COLUMNAS}`,
    [req.params.viajeId, ...valores(req.body)],
  )
  await avisar(req, 'transporte_nuevo', { id: rows[0].id, detalle: trayecto(rows[0]) })
  res.status(201).json({ transporte: { ...rows[0], billetes: [] } })
})

transportesRouter.put('/:id', validarId('id'), validar(esquemaTransporte), comprobarPersonas, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE transportes SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 3}`).join(', ')}, ${MANTENER}, updated_at = now()
     WHERE viaje_id = $1 AND id = $2 RETURNING ${COLUMNAS}, ${BILLETES}, ${CAMBIADO}`,
    [req.params.viajeId, req.params.id, ...valores(req.body)],
  )
  if (!rows[0]) throw noEncontrado()
  const { cambiado, ...transporte } = rows[0]
  if (cambiado) await avisar(req, 'transporte_cambiado', { id: transporte.id, detalle: trayecto(transporte) })
  res.json({ transporte })
})

transportesRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query(
    'DELETE FROM transportes WHERE viaje_id = $1 AND id = $2 RETURNING id, origen, destino',
    [req.params.viajeId, req.params.id],
  )
  if (!rows[0]) throw noEncontrado()
  await avisar(req, 'transporte_borrado', { id: rows[0].id, detalle: trayecto(rows[0]) })
  res.status(204).end()
})

// ?de=<id> si el billete es de una persona. Sin él, es de todo el grupo.
transportesRouter.post(
  '/:id/billetes',
  validarId('id'),
  express.raw({ type: ['application/pdf', 'image/jpeg'], limit: '2mb' }),
  async (req, res) => {
    const { viajeId, id } = req.params
    const tipo = tipoDeArchivo(req.body)
    if (!tipo) throw httpError(400, 'El billete tiene que ser un PDF o una foto.')
    const de = req.query.de || null
    if (de && !(z.uuid().safeParse(de).success && (await estanEnElViaje(viajeId, [de])))) {
      throw httpError(400, 'Elige a alguien del grupo')
    }
    const { rows } = await pool.query(
      `INSERT INTO billetes (transporte_id, de, tipo, datos)
       SELECT id, $3, $4, $5 FROM transportes
       WHERE viaje_id = $1 AND id = $2
         AND (SELECT count(*) FROM billetes b JOIN transportes t ON t.id = b.transporte_id WHERE t.viaje_id = $1)
             < ${MAXIMO_BILLETES}
       RETURNING id, de`,
      [viajeId, id, de, tipo, req.body],
    )
    const { rows: transportes } = await pool.query(
      'SELECT origen, destino FROM transportes WHERE viaje_id = $1 AND id = $2',
      [viajeId, id],
    )
    if (!transportes[0]) throw noEncontrado()
    if (!rows[0]) throw httpError(400, 'Este viaje ya tiene muchos billetes. Borra alguno para añadir más.')
    await avisar(req, 'billete_nuevo', { id: rows[0].id, detalle: trayecto(transportes[0]) })
    res.status(201).json({ billete: rows[0] })
  },
)

const DE_ESTE_VIAJE = `b.id = $3 AND b.transporte_id = t.id AND t.id = $2 AND t.viaje_id = $1`
const delBillete = ({ viajeId, id, billeteId }) => [viajeId, id, billeteId]

transportesRouter.get('/:id/billetes/:billeteId', validarId('id'), validarId('billeteId'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.tipo, b.datos FROM billetes b, transportes t WHERE ${DE_ESTE_VIAJE}`,
    delBillete(req.params),
  )
  if (!rows[0]) throw httpError(404, 'Ese billete no existe')
  res.set('Cache-Control', 'private, no-store').type(rows[0].tipo).send(rows[0].datos)
})

transportesRouter.delete('/:id/billetes/:billeteId', validarId('id'), validarId('billeteId'), async (req, res) => {
  const { rowCount } = await pool.query(
    `DELETE FROM billetes b USING transportes t WHERE ${DE_ESTE_VIAJE}`,
    delBillete(req.params),
  )
  if (!rowCount) throw httpError(404, 'Ese billete no existe')
  res.status(204).end()
})
