// Datos de prueba para desarrollo. Nunca ejecutar contra producción.
// Uso: npm run seed
import bcrypt from 'bcrypt'
import { config } from '../src/config.js'
import { pool } from '../src/db.js'

if (config.isProduction) {
  console.error('El seed no se ejecuta en producción.')
  process.exit(1)
}

// Contraseña de las cuentas de prueba (solo desarrollo)
const PASSWORD_PRUEBA = 'viaje-de-prueba-2026'

const client = await pool.connect()
try {
  await client.query('BEGIN')
  await client.query(
    'TRUNCATE equipaje_items, alojamientos, actividades, participantes, viajes, usuarias CASCADE',
  )

  const hash = await bcrypt.hash(PASSWORD_PRUEBA, 12)
  const { rows: usuarias } = await client.query(
    `INSERT INTO usuarias (email, password_hash, nombre) VALUES
       ('ana@ejemplo.test', $1, 'Ana'),
       ('lucia@ejemplo.test', $1, 'Lucía'),
       ('carmen@ejemplo.test', $1, 'Carmen')
     RETURNING id, nombre`,
    [hash],
  )
  const [ana, lucia] = usuarias

  const {
    rows: [viaje],
  } = await client.query(
    `INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, codigo_invitacion, creada_por)
     VALUES ('Escapada a Lisboa', 'Lisboa, Portugal', '2027-05-14', '2027-05-17', 'LISBOA27', $1)
     RETURNING id`,
    [ana.id],
  )

  await client.query(
    `INSERT INTO participantes (viaje_id, usuaria_id, rol) VALUES
       ($1, $2, 'creadora'),
       ($1, $3, 'participante')`,
    [viaje.id, ana.id, lucia.id],
  )

  await client.query(
    `INSERT INTO actividades (viaje_id, fecha, hora, titulo, lugar, tipo, enlace, creada_por) VALUES
       ($1, '2027-05-14', '18:00', 'Paseo por Alfama', 'Alfama', 'sitio_interes', NULL, $2),
       ($1, '2027-05-15', '10:00', 'Torre de Belém', 'Belém', 'monumento', 'https://www.torrebelem.gov.pt', $2),
       ($1, '2027-05-15', '21:00', 'Cena con fado', 'Bairro Alto', 'restaurante', NULL, $3)`,
    [viaje.id, ana.id, lucia.id],
  )

  await client.query(
    `INSERT INTO alojamientos (viaje_id, nombre, direccion, enlace_reserva, fecha_entrada, fecha_salida)
     VALUES ($1, 'Apartamento en Baixa', 'Rua Augusta 100, Lisboa', 'https://www.booking.com', '2027-05-14', '2027-05-17')`,
    [viaje.id],
  )

  await client.query(
    `INSERT INTO equipaje_items (viaje_id, texto, hecho, creada_por) VALUES
       ($1, 'Pasaporte o DNI', true, $2),
       ($1, 'Adaptador de enchufe', false, $2),
       ($1, 'Calzado cómodo', false, $3)`,
    [viaje.id, ana.id, lucia.id],
  )

  await client.query('COMMIT')
  console.log('Seed aplicado: 3 usuarias, 1 viaje con actividades, alojamiento y equipaje.')
} catch (err) {
  await client.query('ROLLBACK')
  console.error('Error en el seed:', err.message)
  process.exitCode = 1
} finally {
  client.release()
  await pool.end()
}
