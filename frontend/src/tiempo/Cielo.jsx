import Icono from '../components/Icono.jsx'
import { TIEMPOS } from './tiempo.js'

// Un trozo de cielo con el tiempo, los grados y los detalles que toque. Sin 'min', solo una temperatura.
function Cielo({ tipo, titulo = TIEMPOS[tipo], detalles = [], grados, min = null }) {
  const lista = detalles.filter(Boolean)
  return (
    <div className="cielo" data-tiempo={tipo}>
      <Icono nombre={tipo} tam={60} />
      <p>
        <strong>{titulo}</strong>
        {lista.length > 0 && <small>{lista.join(' · ')}</small>}
      </p>
      <p className="grados">
        {min !== null && <span className="solo-lector">Máxima </span>}
        <strong>{grados}°</strong>
        {min !== null && (
          <small>
            <span className="solo-lector">Mínima </span>
            {min}°
          </small>
        )}
      </p>
    </div>
  )
}

export default Cielo
