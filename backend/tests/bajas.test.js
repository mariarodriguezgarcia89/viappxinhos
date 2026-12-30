import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const datosViaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }
const uno = async (consulta, ...valores) => (await pool.query(consulta, valores)).rows[0]

describe.skipIf(!process.env.DATABASE_URL)('bajarse de un viaje y borrarlo', () => {
  const app = createApp()
  let ids, ana, eva, luz, sol, viaje, codigo, ruta, vuelo, cena

  const cliente = (id) => (metodo, camino, cuerpo) => {
    const peticion = request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }
  const bajar = (quien, a) => quien('delete', `${ruta}/participantes/${ids[a]}`)

  // Ana organiza; Eva entró antes que Luz. Sol no está en el viaje.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre)
       SELECT lower(n) || '@ejemplo.test', 'x', n FROM unnest(ARRAY['Ana', 'Eva', 'Luz', 'Sol']) n RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, luz, sol] = ['Ana', 'Eva', 'Luz', 'Sol'].map((nombre) => cliente(ids[nombre]))
    viaje = (await ana('post', '/viajes', datosViaje)).body.viaje.id
    ruta = `/viajes/${viaje}`
    codigo = (await ana('get', ruta)).body.viaje.codigo_invitacion
    await pool.query(
      `INSERT INTO participantes (viaje_id, usuaria_id, unida_at)
       VALUES ($1, $2, now() + interval '1 day'), ($1, $3, now() + interval '2 days')`,
      [viaje, ids.Eva, ids.Luz],
    )
    vuelo = (
      await ana('post', `${ruta}/transportes`, {
        tipo: 'avion',
        origen: 'Vigo',
        destino: 'Oporto',
        fecha_salida: '2027-02-12',
        reservado_por: ids.Eva,
        viajeros: [ids.Ana, ids.Eva],
      })
    ).body.transporte
    cena = (
      await ana('post', `${ruta}/gastos`, {
        concepto: 'Cena',
        centimos: 6000,
        categoria: 'comida',
        fecha: '2027-02-12',
        pagado_por: ids.Ana,
        entre: [ids.Ana, ids.Eva, ids.Luz],
      })
    ).body.gasto
    await pool.query('DELETE FROM avisos')
  })
  afterAll(() => pool.end())

  it('quien se va deja de ver el viaje y suelta lo suyo; gastos y reservas se quedan', async () => {
    const tarea = await uno('INSERT INTO tareas (viaje_id, texto, responsable) VALUES ($1, $2, $3) RETURNING id', viaje, 'Taxi', ids.Eva)
    await pool.query("INSERT INTO equipaje_items (viaje_id, texto, responsable) VALUES ($1, 'Secador', $2)", [viaje, ids.Eva])
    await pool.query(
      `INSERT INTO documentos (viaje_id, solo_para, clase, nombre, tipo, datos)
       VALUES ($1, $2, 'otro', 'DNI', 'image/jpeg', 'x'), ($1, NULL, 'seguro', 'Seguro', 'image/jpeg', 'x')`,
      [viaje, ids.Eva],
    )
    await pool.query("INSERT INTO billetes (transporte_id, de, tipo, datos) VALUES ($1, $2, 'image/jpeg', 'x'), ($1, $3, 'image/jpeg', 'x')", [
      vuelo.id,
      ids.Eva,
      ids.Ana,
    ])
    const votar = async (pregunta) => {
      const { votacion } = (await ana('post', `${ruta}/votaciones`, { pregunta, varias: false, opciones: ['Sí', 'No'] })).body
      await eva('put', `${ruta}/votaciones/${votacion.id}/voto`, { opciones: [votacion.opciones[0].id] })
      return votacion.id
    }
    const [abierta, cerrada] = [await votar('¿Tren?'), await votar('¿Playa?')]
    await ana('patch', `${ruta}/votaciones/${cerrada}`, { cerrada: true })
    await pool.query('DELETE FROM avisos')

    expect((await bajar(eva, 'Eva')).status).toBe(204)
    expect((await eva('get', ruta)).status).toBe(404)
    expect((await eva('get', '/viajes')).body.viajes).toEqual([])

    const despues = (await ana('get', ruta)).body.viaje
    expect(despues.participantes.map(({ nombre }) => nombre)).toEqual(['Ana', 'Luz'])
    expect(despues.bajas).toEqual([{ id: ids.Eva, nombre: 'Eva', avatar: null, transportes: [vuelo.id] }])
    expect(despues.codigo_invitacion).toBe(codigo)

    const { transportes } = (await ana('get', `${ruta}/transportes`)).body
    expect(transportes[0]).toMatchObject({ reservado_por: ids.Eva, viajeros: [ids.Ana] })
    expect(transportes[0].billetes.map(({ de }) => de)).toEqual([ids.Ana])
    expect((await uno('SELECT responsable FROM tareas WHERE id = $1', tarea.id)).responsable).toBeNull()
    expect((await uno('SELECT responsable FROM equipaje_items')).responsable).toBeNull()
    expect((await pool.query('SELECT nombre FROM documentos')).rows).toEqual([{ nombre: 'Seguro' }])
    const { votaciones } = (await ana('get', `${ruta}/votaciones`)).body
    const votos = (id) => votaciones.find((v) => v.id === id).opciones[0].votos
    expect([votos(abierta), votos(cerrada)]).toEqual([[], [ids.Eva]])
    expect((await ana('get', `${ruta}/gastos`)).body.saldos[ids.Eva]).toBe(-2000)
    expect((await luz('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'baja', autora: 'Eva', detalle: null }])
  })

  it('si se va quien organiza, el viaje pasa a quien lleve más tiempo y se le dice', async () => {
    expect((await bajar(ana, 'Ana')).status).toBe(204)
    const { rol, codigo_invitacion } = (await eva('get', ruta)).body.viaje
    expect({ rol, codigo_invitacion }).toEqual({ rol: 'creadora', codigo_invitacion: codigo })
    expect((await eva('get', '/avisos')).body.avisos.map(({ tipo }) => tipo).sort()).toEqual(['baja', 'relevo'])
    expect((await luz('get', '/avisos')).body.avisos.map(({ tipo }) => tipo)).toEqual(['baja'])
  })

  it('solo quien organiza quita a otra persona: conserva lo suyo, pero el código deja de servir', async () => {
    await pool.query(
      "INSERT INTO documentos (viaje_id, solo_para, clase, nombre, tipo, datos) VALUES ($1, $2, 'otro', 'DNI', 'image/jpeg', 'x')",
      [viaje, ids.Eva],
    )
    expect((await bajar(luz, 'Eva')).status).toBe(403)
    expect((await bajar(sol, 'Eva')).status).toBe(404)
    expect((await bajar(ana, 'Sol')).status).toBe(404)
    expect((await ana('delete', `${ruta}/participantes/nada`)).status).toBe(404)
    expect((await bajar(ana, 'Eva')).status).toBe(204)
    expect((await bajar(ana, 'Eva')).status).toBe(404)
    expect((await luz('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'baja', autora: 'Ana', detalle: 'Eva' }])
    expect((await eva('post', '/viajes/unirse', { codigo })).status).toBe(404)

    // Con el código nuevo vuelve, y ya no figura como baja
    const nuevo = (await ana('get', ruta)).body.viaje.codigo_invitacion
    expect((await eva('post', '/viajes/unirse', { codigo: nuevo })).status).toBe(200)
    expect((await ana('get', ruta)).body.viaje.bajas).toEqual([])
    expect((await eva('get', `${ruta}/documentos`)).body.documentos).toMatchObject([{ nombre: 'DNI' }])
  })

  it('sin nadie más no hay de qué bajarse, ni aunque se vayan a la vez', async () => {
    const respuestas = await Promise.all([bajar(ana, 'Ana'), bajar(eva, 'Eva'), bajar(luz, 'Luz')])
    expect(respuestas.map(({ status }) => status).sort()).toEqual([204, 204, 409])
    const { rows } = await pool.query('SELECT rol FROM participantes WHERE viaje_id = $1', [viaje])
    expect(rows).toEqual([{ rol: 'creadora' }])
  })

  it('el resto puede quedarse con su parte de los gastos que elija', async () => {
    const asumir = (quien, gastos, a = 'Eva') => quien('post', `${ruta}/bajas/${ids[a]}/asumir`, { gastos })
    const solo = await ana('post', `${ruta}/gastos`, { ...cena, concepto: 'Maleta', entre: [ids.Eva] })
    expect((await asumir(ana, [cena.id])).status).toBe(404) // todavía sigue en el viaje
    await bajar(eva, 'Eva')
    await pool.query('DELETE FROM avisos')

    expect((await asumir(eva, [cena.id])).status).toBe(404)
    expect((await asumir(sol, [cena.id])).status).toBe(404)
    expect((await asumir(luz, [])).status).toBe(400)
    expect((await asumir(luz, [cena.id, solo.body.gasto.id])).body).toEqual({ cambiados: 1 })
    expect((await asumir(luz, [cena.id])).body).toEqual({ cambiados: 0 })
    const { saldos, gastos } = (await ana('get', `${ruta}/gastos`)).body
    expect(saldos).toEqual({ [ids.Ana]: 9000, [ids.Luz]: -3000, [ids.Eva]: -6000 })
    expect(gastos.find(({ id }) => id === cena.id).entre.sort()).toEqual([ids.Ana, ids.Luz].sort())
    expect((await ana('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'parte_asumida', detalle: 'Eva', cuantos: 1 }])
  })

  it('no toca los gastos de otro viaje', async () => {
    const otro = (await ana('post', '/viajes', datosViaje)).body.viaje.id
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2)', [otro, ids.Eva])
    const ajeno = (await ana('post', `/viajes/${otro}/gastos`, { ...cena, entre: [ids.Ana, ids.Eva] })).body.gasto
    await bajar(eva, 'Eva')
    expect((await luz('post', `${ruta}/bajas/${ids.Eva}/asumir`, { gastos: [ajeno.id] })).body).toEqual({ cambiados: 0 })
    expect((await uno('SELECT cardinality(entre) AS n FROM gastos WHERE id = $1', ajeno.id)).n).toBe(2)
  })

  it('quien se bajó sigue pudiendo figurar en reservas y gastos, pero no viaja', async () => {
    await bajar(eva, 'Eva')
    const editar = (cambios) => ana('put', `${ruta}/transportes/${vuelo.id}`, { ...vuelo, ...cambios })
    expect((await editar({ viajeros: [ids.Ana] })).status).toBe(200)
    expect((await editar({ viajeros: [ids.Eva] })).status).toBe(400)
    expect((await editar({ viajeros: [ids.Ana], reservado_por: ids.Sol })).status).toBe(400)
    const hotel = {
      nombre: 'Hotel',
      direccion: 'Rua Nova, 1',
      fecha_entrada: '2027-02-12',
      fecha_salida: '2027-02-14',
      reservado_por: ids.Eva,
    }
    expect((await ana('post', `${ruta}/alojamientos`, hotel)).status).toBe(201)
    expect((await ana('post', `${ruta}/alojamientos`, { ...hotel, reservado_por: ids.Sol })).status).toBe(400)
    expect((await ana('post', `${ruta}/gastos`, { ...cena, entre: [ids.Ana, ids.Eva] })).status).toBe(201)
    expect((await ana('post', `${ruta}/gastos`, { ...cena, entre: [ids.Ana, ids.Sol] })).status).toBe(400)
  })

  it('borrar el viaje: solo quien organiza, y se va entero', async () => {
    expect((await request(app).delete(ruta)).status).toBe(401)
    expect((await eva('delete', ruta)).status).toBe(403)
    expect((await sol('delete', ruta)).status).toBe(404)
    expect((await ana('delete', ruta)).status).toBe(204)
    expect((await ana('delete', ruta)).status).toBe(404)
    expect((await eva('get', '/viajes')).body.viajes).toEqual([])
    expect((await uno('SELECT (SELECT count(*) FROM gastos) + (SELECT count(*) FROM transportes) AS n')).n).toBe('0')
  })

  it('al borrar la cuenta deja de figurar entre las bajas', async () => {
    await bajar(eva, 'Eva')
    await pool.query('DELETE FROM usuarias WHERE id = $1', [ids.Eva])
    expect((await ana('get', ruta)).body.viaje.bajas).toEqual([])
  })
})
