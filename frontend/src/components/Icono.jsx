import { TRAZOS } from '../dibujo/trazos.js'

// Es decorativo: lo que significa va siempre escrito al lado o en el aria-label del botón.
// 'tam' en múltiplos de 12 para que los píxeles salgan nítidos.
function Icono({ nombre, tam = 24 }) {
  return (
    <svg
      className="icono"
      viewBox="0 0 12 12"
      width={tam}
      height={tam}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRAZOS[nombre]} fill="currentColor" />
    </svg>
  )
}

export default Icono
