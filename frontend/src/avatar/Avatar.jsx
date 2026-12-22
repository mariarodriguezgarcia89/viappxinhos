import { ALTO, ANCHO, dibujar } from './piezas.js'

// Une los píxeles seguidos del mismo color en un solo <rect>.
function Fotograma({ filas, paleta, className }) {
  return (
    <g className={className}>
      {filas.flatMap((fila, y) =>
        [...fila.matchAll(/([a-z])\1*/g)].map((tramo) => (
          <rect
            key={`${tramo.index}-${y}`}
            x={tramo.index}
            y={y}
            width={tramo[0].length}
            height="1"
            fill={paleta[tramo[1]]}
          />
        )),
      )}
    </g>
  )
}

// Personaje pixel art. Es decorativo: el nombre siempre va escrito al lado.
function Avatar({ avatar, alto = 63, andando = false }) {
  const { fotogramas, paleta } = dibujar(avatar)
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
      <Fotograma filas={fotogramas[0]} paleta={paleta} className={andando ? 'avatar-paso-a' : undefined} />
      {andando && <Fotograma filas={fotogramas[1]} paleta={paleta} className="avatar-paso-b" />}
    </svg>
  )
}

export default Avatar
