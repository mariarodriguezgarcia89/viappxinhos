import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { borrarCuenta } from '../src/auth/borrarCuenta.js'
import { firmarToken } from '../src/auth/tokens.js'
import { pool } from '../src/db.js'
import { MAXIMO_ALBUM } from '../src/routes/album.js'

const jpeg = (texto, peso = 20) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from(texto), Buffer.alloc(peso)])
const FOTO = jpeg('grande')
const MINI = jpeg('mini')
const datosViaje = { nombre: 'Oporto', destino: 'Oporto', fecha_inicio: '2027-02-12', fecha_fin: '2027-02-14' }

describe.skipIf(!process.env.DATABASE_URL)('álbum', () => {
  const app = createApp()
  let ids, ana, eva, luz, sol, ruta, viajeId

  const cliente = (id) => (metodo, camino) =>
    request(app)[metodo](camino).set('Authorization', `Bearer ${firmarToken(id)}`)
  const subir = (quien, { foto = FOTO, mini = MINI, dia = '2027-02-13', ultima = 'si' } = {}) => {
    const peticion = quien('post', ruta).field('dia', dia).field('ultima', ultima)
    if (foto) peticion.attach('foto', foto, 'x.jpg')
    if (mini) peticion.attach('mini', mini, 'x.jpg')
    return peticion
  }

  // Ana organiza y va con Eva y Luz; Sol no está en el viaje.
  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre) VALUES ('ana@ejemplo.test', 'x', 'Ana'),
       ('eva@ejemplo.test', 'x', 'Eva'), ('luz@ejemplo.test', 'x', 'Luz'), ('sol@ejemplo.test', 'x', 'Sol')
       RETURNING id, nombre`,
    )
    ids = Object.fromEntries(rows.map(({ id, nombre }) => [nombre, id]))
    ;[ana, eva, luz, sol] = ['Ana', 'Eva', 'Luz', 'Sol'].map((nombre) => cliente(ids[nombre]))
    viajeId = (await ana('post', '/viajes').send(datosViaje)).body.viaje.id
    await pool.query('INSERT INTO participantes (viaje_id, usuaria_id) VALUES ($1, $2), ($1, $3)', [viajeId, ids.Eva, ids.Luz])
    ruta = `/viajes/${viajeId}/album`
  })
  afterAll(() => pool.end())

  it('lo ve el grupo por días, con un solo aviso por tanda, y nadie más', async () => {
    const { foto } = (await subir(eva, { ultima: 'no' })).body
    expect(foto).toEqual({ id: foto.id, autora_id: ids.Eva, dia: '2027-02-13', pie: null })
    await subir(eva, { dia: '2027-02-12' })
    const { body } = await ana('get', ruta)
    expect(body.maximo).toBe(MAXIMO_ALBUM)
    expect(body.fotos.map(({ dia }) => dia)).toEqual(['2027-02-12', '2027-02-13'])
    for (const [camino, esperada] of [[`${ruta}/${foto.id}`, FOTO], [`${ruta}/${foto.id}/mini`, MINI]]) {
      const vista = await luz('get', camino)
      expect(vista.headers['content-type']).toBe('image/jpeg')
      expect(Buffer.compare(vista.body, esperada)).toBe(0)
      expect((await sol('get', camino)).status).toBe(404)
    }
    expect((await ana('get', '/avisos')).body.avisos).toMatchObject([{ tipo: 'foto_album', cuantos: 2 }])

    expect((await sol('get', ruta)).status).toBe(404)
    expect((await subir(sol)).status).toBe(404)
    // Ni desde un viaje propio
    const suyo = (await sol('post', '/viajes').send(datosViaje)).body.viaje
    const desdeElSuyo = `/viajes/${suyo.id}/album/${foto.id}`
    for (const camino of [desdeElSuyo, `${desdeElSuyo}/mini`]) expect((await sol('get', camino)).status).toBe(404)
    expect((await sol('delete', desdeElSuyo)).status).toBe(404)
    expect((await ana('get', ruta)).body.fotos).toHaveLength(2)
  })

  it('el pie lo pone quien la subió; borrarla, también quien organiza', async () => {
    const { foto } = (await subir(eva)).body
    const camino = `${ruta}/${foto.id}`
    const cambio = { pie: 'Puestazo de sol', dia: '2027-02-14' }
    expect((await eva('patch', camino).send(cambio)).body.foto).toMatchObject(cambio)
    expect((await eva('patch', camino).send({ ...cambio, pie: '' })).body.foto.pie).toBeNull()
    expect((await eva('patch', camino).send({ ...cambio, pie: 'x'.repeat(141) })).status).toBe(400)
    expect((await ana('patch', camino).send(cambio)).status).toBe(404)
    expect((await luz('delete', camino)).status).toBe(404)
    expect((await ana('delete', camino)).status).toBe(204)
    const otra = (await subir(eva)).body.foto
    expect((await eva('delete', `${ruta}/${otra.id}`)).status).toBe(204)
    expect((await ana('get', ruta)).body.fotos).toEqual([])
  })

  it('solo admite fotos, de un peso razonable y hasta llenarse', async () => {
    const malas = [
      { foto: null }, { mini: null }, { foto: Buffer.from('%PDF-1.7') }, { mini: Buffer.from('<svg>') },
      { foto: jpeg('x', 401 * 1024) }, { mini: jpeg('x', 81 * 1024) }, { dia: 'ayer' },
    ]
    for (const mala of malas) expect((await subir(ana, mala)).status).toBe(400)
    await pool.query(
      `INSERT INTO album (viaje_id, autora_id, dia, datos, mini)
       SELECT $1, $2, '2027-02-12', 'x', 'x' FROM generate_series(1, ${MAXIMO_ALBUM})`,
      [viajeId, ids.Ana],
    )
    expect((await subir(ana)).status).toBe(409)
  })

  it('al bajarse del viaje sus fotos se quedan; al borrar la cuenta, se van', async () => {
    await subir(eva)
    await subir(luz)
    expect((await eva('delete', `/viajes/${viajeId}/participantes/${ids.Eva}`)).status).toBeLessThan(300)
    expect((await eva('get', ruta)).status).toBe(404)
    expect((await ana('get', ruta)).body.fotos).toHaveLength(2)
    await borrarCuenta(ids.Eva)
    expect((await ana('get', ruta)).body.fotos).toMatchObject([{ autora_id: ids.Luz }])
  })
})
