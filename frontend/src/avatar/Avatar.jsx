import { useMemo } from 'react'
import { ALTO, ANCHO, dibujar } from './piezas.js'

function Fotograma({ trazos, className }) {
  return (
    <g className={className}>
      {trazos.map(([color, d]) => (
        <path key={color} fill={color} d={d} />
      ))}
    </g>
  )
}

// Personaje pixel art. Es decorativo: el nombre siempre va escrito al lado.
// "alto" tiene que ser múltiplo de 63 para que cada píxel del dibujo salga nítido.
function Avatar({ avatar, alto = ALTO, andando = false }) {
  const [a, b] = useMemo(() => dibujar(avatar), [avatar])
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
      <Fotograma trazos={a} className={andando ? 'avatar-paso-a' : undefined} />
      {andando && <Fotograma trazos={b} className="avatar-paso-b" />}
    </svg>
  )
}

export default Avatar
