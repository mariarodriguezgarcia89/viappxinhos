import { memo, useMemo } from 'react'
import { ALTO, ANCHO, dibujar } from './piezas.js'

const pintarTrazos = (trazos) => trazos.map(([color, d]) => <path key={color} fill={color} d={d} />)

// Retrato pixel art. Es decorativo: el nombre siempre va escrito al lado.
// "alto" tiene que ser múltiplo de 112 para que cada píxel del dibujo salga nítido.
function Avatar({ avatar, alto = ALTO, parpadea = false }) {
  const { retrato, parpados } = useMemo(() => dibujar(avatar, parpadea), [avatar, parpadea])
  return (
    <svg
      className="avatar"
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      width={(alto * ANCHO) / ALTO}
      height={alto}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {pintarTrazos(retrato)}
      {parpadea && <g className="avatar-parpados">{pintarTrazos(parpados)}</g>}
    </svg>
  )
}

export default memo(Avatar)
