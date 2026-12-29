import Icono from '../components/Icono.jsx'
import { haceCuanto } from '../viajes/fechas.js'
import { useConexion } from './conexion.js'

function SinConexion() {
  const conexion = useConexion()
  if (!conexion) return null
  const { como, desde } = conexion
  return (
    <p className="sin-conexion" role="status">
      <Icono nombre={como === 'sin' ? 'sinconexion' : 'reloj'} />
      <span>
        <strong>{como === 'sin' ? 'Sin conexión.' : 'Conectando…'}</strong>{' '}
        {desde && `Ves lo guardado ${haceCuanto(desde).replace('ahora', 'hace un momento')}.`}
      </span>
    </p>
  )
}

export default SinConexion
