import { Router } from 'express'
import { pool } from '../db.js'
import { httpError } from '../httpError.js'
import { validarId } from '../middlewares/requiereParticipante.js'
import { validar } from '../middlewares/validar.js'
import { avisar } from '../viajes/avisar.js'
import { calcularDeudas, calcularSaldos, repartir } from '../viajes/cuentas.js'
import { esquemaCambiarPago, esquemaGasto, esquemaPago } from '../viajes/esquemas.js'

// El orden es el de los parámetros de las consultas.
const CAMPOS = ['concepto', 'centimos', 'categoria', 'fecha', 'pagado_por', 'entre', 'reserva_id', 'moneda', 'importe']
const COLUMNAS = ['id', ...CAMPOS, 'es_pago'].join(', ')
// Guardar sin cambiar nada no avisa a nadie. (old y new en RETURNING: PostgreSQL 18.)
const CAMBIADO = "to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at' AS cambiado"

// Cuelga de /viajes/:viajeId, que ya comprueba que se participa en el viaje. Todas las consultas
// filtran además por viaje_id: un gasto de otro viaje es como si no existiera.
export const gastosRouter = Router({ mergeParams: true })

const valores = (datos) => CAMPOS.map((campo) => datos[campo])
const noEncontrado = () => httpError(404, 'Ese gasto no existe')
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' })
const datosNoValidos = (res, campo, mensaje) =>
  res.status(400).json({ error: 'Datos no válidos', detalles: [{ campo, mensaje }] })

// Quienes están en el viaje y quienes se bajaron: pueden tener cuentas pendientes.
const gente = async (viajeId) =>
  (
    await pool.query(
      `SELECT id, nombre FROM usuarias WHERE id IN (
         SELECT usuaria_id FROM participantes WHERE viaje_id = $1 UNION SELECT usuaria_id FROM bajas WHERE viaje_id = $1)`,
      [viajeId],
    )
  ).rows

// Quien paga y quienes participan tienen que ser del viaje, o haber estado ya en ese gasto: así
// se puede corregir uno antiguo aunque alguien haya borrado su cuenta.
async function comprobarPersonas(req, res, next) {
  const { viajeId, id } = req.params
  const valen = new Set((await gente(viajeId)).map((persona) => persona.id))
  if (id) {
    const { rows } = await pool.query('SELECT pagado_por, entre FROM gastos WHERE viaje_id = $1 AND id = $2', [
      viajeId,
      id,
    ])
    for (const persona of rows[0] ? [rows[0].pagado_por, ...rows[0].entre] : []) valen.add(persona)
  }
  if (!valen.has(req.body.pagado_por)) return datosNoValidos(res, 'pagado_por', 'Elige a alguien del grupo')
  if (!req.body.entre.every((persona) => valen.has(persona))) {
    return datosNoValidos(res, 'entre', 'Elige a gente del grupo')
  }
  next()
}

// La base de datos no deja apuntar dos veces la misma reserva, aunque lo hagan dos personas a la vez.
async function guardar(consulta, parametros) {
  try {
    return (await pool.query(consulta, parametros)).rows[0]
  } catch (err) {
    if (err.code === '23505') throw httpError(409, 'Esa reserva ya está apuntada en los gastos')
    throw err
  }
}

gastosRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM gastos WHERE viaje_id = $1 ORDER BY gastos.fecha DESC, created_at DESC`,
    [req.params.viajeId],
  )
  const saldos = calcularSaldos(rows)
  const deVerdad = rows.filter((gasto) => !gasto.es_pago)
  res.json({
    gastos: rows,
    total: deVerdad.reduce((suma, { centimos }) => suma + centimos, 0),
    mi_parte: deVerdad.reduce((suma, gasto) => suma + (repartir(gasto).get(req.usuariaId) ?? 0), 0),
    saldos: Object.fromEntries(saldos),
    deudas: calcularDeudas(saldos),
  })
})

gastosRouter.post('/', validar(esquemaGasto), comprobarPersonas, async (req, res) => {
  const gasto = await guardar(
    `INSERT INTO gastos (viaje_id, ${CAMPOS.join(', ')})
     VALUES ($1, ${CAMPOS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING ${COLUMNAS}`,
    [req.params.viajeId, ...valores(req.body)],
  )
  await avisar(req, 'gasto_nuevo', { id: gasto.id, detalle: gasto.concepto })
  res.status(201).json({ gasto })
})

// Apuntar que alguien ha pagado lo que debía. La app no mueve dinero.
gastosRouter.post('/pagos', validar(esquemaPago), async (req, res) => {
  const { de, a, centimos, fecha } = req.body
  // Puede ser alguien que ya no esté, si le quedaba algo pendiente
  const { rows } = await pool.query(
    `SELECT usuaria_id AS id FROM participantes WHERE viaje_id = $1
     UNION SELECT pagado_por FROM gastos WHERE viaje_id = $1
     UNION SELECT unnest(entre) FROM gastos WHERE viaje_id = $1`,
    [req.params.viajeId],
  )
  const valen = new Set(rows.map(({ id }) => id))
  if (!valen.has(de)) return datosNoValidos(res, 'de', 'Elige a alguien del grupo')
  if (!valen.has(a)) return datosNoValidos(res, 'a', 'Elige a alguien del grupo')
  const pago = await guardar(
    `INSERT INTO gastos (viaje_id, concepto, centimos, categoria, fecha, pagado_por, entre, es_pago)
     VALUES ($1, 'Pago', $2, 'otro', $3, $4, ARRAY[$5::uuid], true) RETURNING ${COLUMNAS}`,
    [req.params.viajeId, centimos, fecha, de, a],
  )
  const nombres = new Map((await gente(req.params.viajeId)).map(({ id, nombre }) => [id, nombre]))
  const nombre = (id) => nombres.get(id) ?? 'alguien que ya no está'
  await avisar(req, 'pago_nuevo', {
    id: pago.id,
    detalle: `${nombre(de)} → ${nombre(a)}, ${euros.format(centimos / 100)}`,
  })
  res.status(201).json({ gasto: pago })
})

gastosRouter.put('/pagos/:id', validarId('id'), validar(esquemaCambiarPago), async (req, res) => {
  const fila = await guardar(
    `UPDATE gastos SET centimos = $3, fecha = $4 WHERE viaje_id = $1 AND id = $2 AND es_pago
     RETURNING ${COLUMNAS}, ${CAMBIADO}`,
    [req.params.viajeId, req.params.id, req.body.centimos, req.body.fecha],
  )
  if (!fila) throw noEncontrado()
  const { cambiado, ...pago } = fila
  if (cambiado) await avisar(req, 'gasto_cambiado', { id: pago.id, detalle: pago.concepto })
  res.json({ gasto: pago })
})

gastosRouter.put('/:id', validarId('id'), validar(esquemaGasto), comprobarPersonas, async (req, res) => {
  const fila = await guardar(
    `UPDATE gastos SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 3}`).join(', ')}
     WHERE viaje_id = $1 AND id = $2 AND NOT es_pago RETURNING ${COLUMNAS}, ${CAMBIADO}`,
    [req.params.viajeId, req.params.id, ...valores(req.body)],
  )
  if (!fila) throw noEncontrado()
  const { cambiado, ...gasto } = fila
  if (cambiado) await avisar(req, 'gasto_cambiado', { id: gasto.id, detalle: gasto.concepto })
  res.json({ gasto })
})

gastosRouter.delete('/:id', validarId('id'), async (req, res) => {
  const { rows } = await pool.query('DELETE FROM gastos WHERE viaje_id = $1 AND id = $2 RETURNING id, concepto', [
    req.params.viajeId,
    req.params.id,
  ])
  if (!rows[0]) throw noEncontrado()
  await avisar(req, 'gasto_borrado', { id: rows[0].id, detalle: rows[0].concepto })
  res.status(204).end()
})
