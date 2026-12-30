import Icono from '../components/Icono.jsx'
import Alojamientos from './Alojamientos.jsx'
import Documentos from './Documentos.jsx'
import Transportes from './Transportes.jsx'

function Reservas({ viaje, guardado }) {
  return (
    <>
      {guardado && (
        <p className="llevado">
          <Icono nombre="hecho" />
          Guardado en este dispositivo: se abre sin conexión.
        </p>
      )}
      <Documentos viaje={viaje} />
      <Transportes viaje={viaje} />
      <Alojamientos viaje={viaje} />
    </>
  )
}

export default Reservas
