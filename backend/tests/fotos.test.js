import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const datosViaje = { nombre: 'Lisboa', destino: 'Lisboa', fecha_inicio: '2027-05-14', fecha_fin: '2027-05-17' }
const wikimedia = {
  url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Foto.jpg/960px-Foto.jpg',
  pagina: 'https://commons.wikimedia.org/wiki/File:Foto.jpg',
  autor: 'Persona Inventada',
  licencia: 'CC BY-SA 4.0',
}
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])

describe.skipIf(!process.env.DATABASE_URL)('fotos', () => {
  const app = createApp()
  let ana, eva, viaje

  const cliente = (id) => (metodo, ruta, cuerpo, tipo) => {
    const peticion = request(app)[metodo](ruta).set('Authorization', `Bearer ${firmarToken(id)}`)
    if (tipo) peticion.set('Content-Type', tipo)
    return cuerpo === undefined ? peticion : peticion.send(cuerpo)
  }

  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre)
       VALUES ('ana@ejemplo.test', 'x', 'Ana'), ('eva@ejemplo.test', 'x', 'Eva') RETURNING id, nombre`,
    )
    ana = cliente(rows.find((u) => u.nombre === 'Ana').id)
    eva = cliente(rows.find((u) => u.nombre === 'Eva').id)
    viaje = (await ana('post', '/viajes', { ...datosViaje, foto: wikimedia })).body.viaje
  })
  afterAll(() => pool.end())

  it('la foto de Wikimedia se guarda en viajes, planes y alojamientos', async () => {
    expect(viaje.foto).toEqual(wikimedia)
    expect((await ana('get', '/viajes')).body.viajes[0].foto).toEqual(wikimedia)
    expect((await ana('get', `/viajes/${viaje.id}`)).body.viaje.foto).toEqual(wikimedia)

    const plan = { titulo: 'Paseo', tipo: 'tour', fecha: '2027-05-14', foto: wikimedia }
    const { actividad } = (await ana('post', `/viajes/${viaje.id}/actividades`, plan)).body
    expect(actividad.foto).toEqual(wikimedia)
    const sin = await ana('put', `/viajes/${viaje.id}/actividades/${actividad.id}`, { ...plan, foto: null })
    expect(sin.body.actividad.foto).toBeNull()

    const casa = { nombre: 'Casa', direccion: 'Calle', fecha_entrada: '2027-05-14', fecha_salida: '2027-05-15' }
    const res = await ana('post', `/viajes/${viaje.id}/alojamientos`, { ...casa, foto: wikimedia })
    expect(res.body.alojamiento.foto).toEqual(wikimedia)
  })

  it('no admite fotos de otros sitios (400)', async () => {
    const estado = async (cambios) =>
      (await ana('post', '/viajes', { ...datosViaje, foto: { ...wikimedia, ...cambios } })).status
    expect(await estado({ url: 'https://ejemplo.test/espia.jpg' })).toBe(400)
    expect(await estado({ url: 'https://upload.wikimedia.org.ejemplo.test/a.jpg' })).toBe(400)
    expect(await estado({ pagina: 'javascript:alert(1)' })).toBe(400)
  })

  it('una foto propia la ve el grupo y nadie más', async () => {
    const ruta = `/viajes/${viaje.id}/fotos`
    const subida = await ana('post', ruta, JPEG, 'image/jpeg')
    expect(subida.status).toBe(201)
    const { id } = subida.body.foto

    const vista = await ana('get', `${ruta}/${id}`)
    expect(vista.headers['content-type']).toBe('image/jpeg')
    expect(Buffer.compare(vista.body, JPEG)).toBe(0)

    expect((await eva('get', `${ruta}/${id}`)).status).toBe(404)
    expect((await eva('post', ruta, JPEG, 'image/jpeg')).status).toBe(404)
    // Ni entrando por un viaje propio
    const deEva = (await eva('post', '/viajes', datosViaje)).body.viaje
    expect((await eva('get', `/viajes/${deEva.id}/fotos/${id}`)).status).toBe(404)
  })

  it('solo guarda JPEG y que no pesen demasiado', async () => {
    const ruta = `/viajes/${viaje.id}/fotos`
    expect((await ana('post', ruta, Buffer.from('<svg onload=alert(1)>'), 'image/jpeg')).status).toBe(400)
    expect((await ana('post', ruta, JPEG, 'image/png')).status).toBe(400)
    const grande = Buffer.concat([JPEG, Buffer.alloc(500 * 1024)])
    expect((await ana('post', ruta, grande, 'image/jpeg')).status).toBe(413)
  })

  it('la foto de la cabecera es de cada cual', async () => {
    const ruta = '/auth/yo/portada'
    expect((await ana('get', ruta)).status).toBe(404)
    const { portada } = (await ana('put', ruta, JPEG, 'image/jpeg')).body
    expect((await ana('get', '/auth/yo')).body.usuaria.portada).toBe(portada)
    expect(Buffer.compare((await ana('get', ruta)).body, JPEG)).toBe(0)
    expect((await eva('get', ruta)).status).toBe(404)
    expect((await eva('get', '/auth/yo')).body.usuaria.portada).toBeNull()

    const otra = await ana('put', ruta, JPEG, 'image/jpeg')
    expect(otra.body.portada).not.toBe(portada)
    expect((await ana('put', ruta, Buffer.from('nada'), 'image/jpeg')).status).toBe(400)
    expect((await request(app).get(ruta)).status).toBe(401)
    expect((await ana('delete', ruta)).status).toBe(204)
    expect((await ana('get', ruta)).status).toBe(404)
  })

  it('al subir otra se borran las que llevan más de un día sin usarse', async () => {
    const ruta = `/viajes/${viaje.id}/fotos`
    const subir = async () => (await ana('post', ruta, JPEG, 'image/jpeg')).body.foto.id
    const [usada, suelta, delViaje] = [await subir(), await subir(), await subir()]
    await ana('put', `/viajes/${viaje.id}`, { ...datosViaje, foto: { id: delViaje } })
    const casa = { nombre: 'Casa', direccion: 'Calle', fecha_entrada: '2027-05-14', fecha_salida: '2027-05-15' }
    await ana('post', `/viajes/${viaje.id}/alojamientos`, { ...casa, foto: { id: usada } })
    await pool.query("UPDATE fotos SET created_at = now() - interval '2 days'")
    await subir()
    expect((await ana('get', `${ruta}/${usada}`)).status).toBe(200)
    expect((await ana('get', `${ruta}/${delViaje}`)).status).toBe(200)
    expect((await ana('get', `${ruta}/${suelta}`)).status).toBe(404)
  })
})
