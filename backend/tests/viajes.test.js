import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/db.js'
import { firmarToken } from '../src/auth/tokens.js'

const hayBaseDeDatos = Boolean(process.env.DATABASE_URL)

const datosViaje = {
  nombre: 'Escapada a Lisboa',
  destino: 'Lisboa, Portugal',
  fecha_inicio: '2027-05-14',
  fecha_fin: '2027-05-17',
}
const datosAlojamiento = {
  nombre: 'Apartamento en Baixa',
  direccion: 'Rua Augusta 100',
  enlace_reserva: 'https://www.booking.com/x',
  fecha_entrada: '2027-05-14',
  fecha_salida: '2027-05-17',
}
const ID_INEXISTENTE = '3f0e8a52-6f0d-4c0b-9d0e-1f2a3b4c5d6e'

describe.skipIf(!hayBaseDeDatos)('viajes', () => {
  const app = createApp()
  let ana, eva

  // Cliente de la API con la sesión de una usuaria
  const cliente = (id) => {
    const pedir = (metodo) => (ruta, cuerpo) => {
      const peticion = request(app)[metodo](ruta).set('Authorization', `Bearer ${firmarToken(id)}`)
      return cuerpo === undefined ? peticion : peticion.send(cuerpo)
    }
    return { id, get: pedir('get'), post: pedir('post'), put: pedir('put'), delete: pedir('delete') }
  }
  const crearViaje = async (quien, datos = datosViaje) => (await quien.post('/viajes', datos)).body.viaje
  const codigoDe = async (quien, id) => (await quien.get(`/viajes/${id}`)).body.viaje.codigo_invitacion

  beforeEach(async () => {
    await pool.query('TRUNCATE usuarias, viajes CASCADE')
    // Sin pasar por el registro, que con bcrypt es lento
    const { rows } = await pool.query(
      `INSERT INTO usuarias (email, password_hash, nombre)
       VALUES ('ana@ejemplo.test', 'x', 'Ana'), ('eva@ejemplo.test', 'x', 'Eva') RETURNING id, nombre`,
    )
    ana = cliente(rows.find((u) => u.nombre === 'Ana').id)
    eva = cliente(rows.find((u) => u.nombre === 'Eva').id)
  })

  afterAll(async () => {
    await pool.end()
  })

  it('exige sesión (401)', async () => {
    expect((await request(app).get('/viajes')).status).toBe(401)
    expect((await request(app).post('/viajes').send(datosViaje)).status).toBe(401)
    expect((await request(app).get(`/viajes/${ID_INEXISTENTE}/alojamientos`)).status).toBe(401)
  })

  it('crea un viaje, con quien lo crea dentro, y no cambia las fechas de día', async () => {
    const res = await ana.post('/viajes', datosViaje)
    expect(res.status).toBe(201)
    expect(res.body.viaje).toMatchObject(datosViaje)

    const { viaje } = (await ana.get(`/viajes/${res.body.viaje.id}`)).body
    expect(viaje).toMatchObject({ ...datosViaje, rol: 'creadora' })
    expect(viaje.codigo_invitacion).toMatch(/^[A-Z2-9]{10}$/)
    expect(viaje.participantes).toEqual([{ id: ana.id, nombre: 'Ana', avatar: null, rol: 'creadora', estado: null }])
  })

  it('valida los datos del viaje (400 con detalles por campo)', async () => {
    const campos = async (datos) => (await ana.post('/viajes', datos)).body.detalles?.map((d) => d.campo)
    expect(await campos({ nombre: ' ', fecha_inicio: '2027-02-30' })).toEqual(
      expect.arrayContaining(['nombre', 'destino', 'fecha_inicio', 'fecha_fin']),
    )
    expect(await campos({ ...datosViaje, fecha_fin: '2027-05-13' })).toEqual(['fecha_fin'])
  })

  it('rechaza un token de una cuenta que ya no existe (401)', async () => {
    expect((await cliente(ID_INEXISTENTE).post('/viajes', datosViaje)).status).toBe(401)
  })

  it('lista solo mis viajes: los próximos primero y los pasados al final', async () => {
    await crearViaje(ana, { ...datosViaje, nombre: 'Pasado', fecha_inicio: '2020-01-01', fecha_fin: '2020-01-05' })
    await crearViaje(ana, { ...datosViaje, nombre: 'Lejano', fecha_inicio: '2099-01-01', fecha_fin: '2099-01-05' })
    await crearViaje(ana, { ...datosViaje, nombre: 'Cercano', fecha_inicio: '2098-01-01', fecha_fin: '2098-01-05' })
    await crearViaje(eva, { ...datosViaje, nombre: 'De Eva' })
    const { viajes } = (await ana.get('/viajes')).body
    expect(viajes.map((v) => v.nombre)).toEqual(['Cercano', 'Lejano', 'Pasado'])
    expect(viajes[0].participantes).toBe(1)
    expect(viajes[0]).not.toHaveProperty('codigo_invitacion')
  })

  it('quien no participa no puede ver ni tocar nada del viaje (404)', async () => {
    const { id } = await crearViaje(ana)
    const { alojamiento } = (await ana.post(`/viajes/${id}/alojamientos`, datosAlojamiento)).body
    const respuestas = await Promise.all([
      eva.get(`/viajes/${id}`),
      eva.put(`/viajes/${id}`, { ...datosViaje, nombre: 'Robado' }),
      eva.post(`/viajes/${id}/codigo`),
      eva.get(`/viajes/${id}/alojamientos`),
      eva.post(`/viajes/${id}/alojamientos`, datosAlojamiento),
      eva.put(`/viajes/${id}/alojamientos/${alojamiento.id}`, datosAlojamiento),
      eva.delete(`/viajes/${id}/alojamientos/${alojamiento.id}`),
    ])
    expect(respuestas.map((r) => r.status)).toEqual(Array(7).fill(404))
    // Igual que un viaje que no existe o un id mal escrito
    expect((await eva.get(`/viajes/${ID_INEXISTENTE}`)).body).toEqual(respuestas[0].body)
    expect((await eva.get('/viajes/no-es-un-id')).status).toBe(404)

    expect((await ana.get(`/viajes/${id}`)).body.viaje.nombre).toBe(datosViaje.nombre)
    expect((await ana.get(`/viajes/${id}/alojamientos`)).body.alojamientos).toHaveLength(1)
  })

  describe('invitaciones', () => {
    it('con el código se entra en el viaje y se puede editar, pero no ver ni cambiar el código', async () => {
      const { id } = await crearViaje(ana)
      const codigo = await codigoDe(ana, id)
      // Escrito a mano: minúsculas y guion
      const res = await eva.post('/viajes/unirse', { codigo: `${codigo.slice(0, 5)}-${codigo.slice(5)}`.toLowerCase() })
      expect(res.status).toBe(200)
      expect(res.body.viaje.id).toBe(id)

      const { viaje } = (await eva.get(`/viajes/${id}`)).body
      expect(viaje.participantes.map((p) => p.nombre)).toEqual(['Ana', 'Eva'])
      expect(viaje).not.toHaveProperty('codigo_invitacion')
      expect((await eva.put(`/viajes/${id}`, { ...datosViaje, nombre: 'Lisboa y Sintra' })).status).toBe(200)
      expect((await eva.post(`/viajes/${id}/codigo`)).status).toBe(403)
    })

    it('unirse dos veces no duplica ni quita el rol a quien lo creó', async () => {
      const { id } = await crearViaje(ana)
      const codigo = await codigoDe(ana, id)
      expect((await ana.post('/viajes/unirse', { codigo })).status).toBe(200)
      const { viaje } = (await ana.get(`/viajes/${id}`)).body
      expect(viaje.participantes).toHaveLength(1)
      expect(viaje.rol).toBe('creadora')
    })

    it('al cambiar el código, el anterior deja de servir', async () => {
      const { id } = await crearViaje(ana)
      const viejo = await codigoDe(ana, id)
      const nuevo = (await ana.post(`/viajes/${id}/codigo`)).body.codigo_invitacion
      expect(nuevo).not.toBe(viejo)
      expect((await eva.post('/viajes/unirse', { codigo: viejo })).status).toBe(404)
      expect((await eva.post('/viajes/unirse', { codigo: nuevo })).status).toBe(200)
    })

    it('limita los intentos fallidos (429)', async () => {
      const appLimitada = createApp({ viajes: { maxIntentosCodigo: 2 } })
      const intento = () =>
        request(appLimitada)
          .post('/viajes/unirse')
          .set('Authorization', `Bearer ${firmarToken(eva.id)}`)
          .send({ codigo: 'NOEXISTE22' })
      expect([(await intento()).status, (await intento()).status, (await intento()).status]).toEqual([404, 404, 429])
    })
  })

  describe('alojamientos', () => {
    it('se añaden, editan y borran', async () => {
      const ruta = `/viajes/${(await crearViaje(ana)).id}/alojamientos`
      const creado = await ana.post(ruta, datosAlojamiento)
      expect(creado.status).toBe(201)
      expect(creado.body.alojamiento).toMatchObject(datosAlojamiento)

      const { id } = creado.body.alojamiento
      const editado = await ana.put(`${ruta}/${id}`, { ...datosAlojamiento, nombre: 'Hotel', enlace_reserva: '' })
      expect(editado.body.alojamiento).toMatchObject({ nombre: 'Hotel', enlace_reserva: null })

      expect((await ana.delete(`${ruta}/${id}`)).status).toBe(204)
      expect((await ana.delete(`${ruta}/${id}`)).status).toBe(404)
      expect((await ana.get(ruta)).body.alojamientos).toEqual([])
    })

    it('guarda los datos de la reserva y los ve todo el grupo', async () => {
      const { id: viajeId } = await crearViaje(ana)
      await eva.post('/viajes/unirse', { codigo: await codigoDe(ana, viajeId) })
      const ruta = `/viajes/${viajeId}/alojamientos`
      const reserva = {
        ...datosAlojamiento,
        sitio: 'booking',
        reservado_por: ana.id,
        numero_reserva: '1234.567.890',
        pin: '0042',
        hora_entrada: '15:00',
        hora_salida: '11:00',
        habitacion: 'Habitación doble',
        huespedes: '2 adultos',
        desayuno: false,
        cancelacion: 'Gratis hasta el 10 de mayo',
        precio: '€ 240',
        telefono: '+351 220 000 000',
        nota: 'Pagado',
      }
      const { alojamiento } = (await ana.post(ruta, reserva)).body
      expect(alojamiento).toMatchObject(reserva)
      expect((await eva.get(ruta)).body.alojamientos).toEqual([alojamiento])

      // Vaciar un dato lo quita; «sin desayuno» no es lo mismo que no saberlo
      const cambios = { nota: ' ', desayuno: null, hora_salida: '' }
      const editado = await eva.put(`${ruta}/${alojamiento.id}`, { ...reserva, ...cambios })
      expect(editado.body.alojamiento).toMatchObject({ nota: null, desayuno: null, hora_salida: null, pin: '0042' })
    })

    it('solo puede haber reservado alguien del viaje, y en Booking o Airbnb (400)', async () => {
      const ruta = `/viajes/${(await crearViaje(ana)).id}/alojamientos`
      const campos = async (cambios) =>
        (await ana.post(ruta, { ...datosAlojamiento, ...cambios })).body.detalles?.map((d) => d.campo)
      expect(await campos({ reservado_por: eva.id })).toEqual(['reservado_por'])
      expect(await campos({ reservado_por: 'ana' })).toEqual(['reservado_por'])
      expect(await campos({ sitio: 'otro' })).toEqual(['sitio'])
      expect(await campos({ hora_entrada: '25:00', desayuno: 'si' })).toEqual(['hora_entrada', 'desayuno'])
    })

    it('rechaza enlaces peligrosos y fechas al revés (400)', async () => {
      const ruta = `/viajes/${(await crearViaje(ana)).id}/alojamientos`
      const campos = async (cambios) =>
        (await ana.post(ruta, { ...datosAlojamiento, ...cambios })).body.detalles?.map((d) => d.campo)
      expect(await campos({ enlace_reserva: 'javascript:alert(1)' })).toEqual(['enlace_reserva'])
      expect(await campos({ enlace_reserva: 'booking' })).toEqual(['enlace_reserva'])
      expect(await campos({ fecha_salida: datosAlojamiento.fecha_entrada })).toEqual(['fecha_salida'])
    })

    it('no se llega al alojamiento de otro viaje desde uno propio (404)', async () => {
      const deAna = await crearViaje(ana)
      const deEva = await crearViaje(eva)
      const { alojamiento } = (await ana.post(`/viajes/${deAna.id}/alojamientos`, datosAlojamiento)).body
      const ruta = `/viajes/${deEva.id}/alojamientos/${alojamiento.id}`
      expect((await eva.put(ruta, datosAlojamiento)).status).toBe(404)
      expect((await eva.delete(ruta)).status).toBe(404)
      expect((await ana.get(`/viajes/${deAna.id}/alojamientos`)).body.alojamientos).toHaveLength(1)
    })
  })
})
