import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Icono from '../components/Icono.jsx'
import { diasHasta, plazo } from './fechas.js'
import { TRANSPORTES } from './transportes.js'
import { useDatos } from './useDatos.js'

// Recordatorio en el inicio: reservas de cualquier viaje que pronto no se podrán cancelar gratis.
// Desde Reservas se decide si se mantienen.
function Cancelaciones() {
  const { usuaria } = useAuth()
  const { datos } = useDatos('/cancelaciones')
  const pendientes = (datos?.cancelaciones ?? []).filter((reserva) => diasHasta(reserva.cancelar_hasta) >= 0)
  if (pendientes.length === 0) return null
  return (
    <section className="tarjeta avisos cancelaciones" aria-labelledby="cancelaciones-titulo">
      <header>
        <Icono nombre="reloj" />
        <h2 id="cancelaciones-titulo">Para cancelar gratis</h2>
      </header>
      <ul>
        {pendientes.map((reserva) => (
          <li key={reserva.id}>
            <Link to={`/viajes/${reserva.viaje_id}/reservas`}>
              <span className="loseta-icono">
                <Icono nombre={TRANSPORTES[reserva.tipo]?.icono ?? 'cama'} />
              </span>
              <span>
                <strong>{reserva.nombre}</strong>
                <span className="cuando">{plazo(reserva.cancelar_hasta)}</span>
                <small>
                  {[
                    reserva.viaje,
                    reserva.reservado_por === usuaria.id ? 'Reservaste tú' : reserva.reservo && `Reservó ${reserva.reservo}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Cancelaciones
