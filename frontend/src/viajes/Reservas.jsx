import Alojamientos from './Alojamientos.jsx'
import Transportes from './Transportes.jsx'

function Reservas({ viaje }) {
  return (
    <>
      <Transportes viaje={viaje} />
      <Alojamientos viaje={viaje} />
    </>
  )
}

export default Reservas
