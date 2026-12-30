import { Link } from 'react-router'
import Icono from '../components/Icono.jsx'

// Botones con dibujo que llevan a otras pantallas del viaje. 'notas', { id: texto }, para lo pendiente.
function Puertas({ viaje, secciones, notas = {}, ...resto }) {
  const lista = Object.entries(secciones)
  return (
    <nav className="puertas" {...resto}>
      {lista.map(([id, { nombre, icono }]) => (
        <Link key={id} to={`/viajes/${viaje.id}/${id}`} data-seccion={id}>
          <Icono nombre={icono} tam={48} />
          <strong>{nombre}</strong>
          {notas[id] && <small>{notas[id]}</small>}
        </Link>
      ))}
    </nav>
  )
}

export default Puertas
