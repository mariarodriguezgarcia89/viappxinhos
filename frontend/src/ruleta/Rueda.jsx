import Avatar from '../avatar/Avatar.jsx'
import { VISTAS } from '../avatar/piezas.js'
import { colorDe, trozo } from './rueda.js'

const RADIO = 150

// La rueda con la cara de cada cual. Es decorativa: quién juega y quién sale va siempre escrito.
function Rueda({ gente, giro }) {
  const alto = gente.length <= 5 ? 80 : gente.length <= 8 ? 62 : gente.length <= 12 ? 46 : 32
  const ancho = (alto * VISTAS.cara.ancho) / VISTAS.cara.alto
  return (
    <div className="rueda" aria-hidden="true">
      <svg viewBox="-160 -160 320 320">
        <circle r="158" fill="#17302b" />
        <g className="rueda-disco" style={{ transform: `rotate(${giro}deg)` }}>
          {gente.map((persona, i) => (
            <g key={persona.id}>
              <path d={trozo(i, gente.length, RADIO)} fill={colorDe(i, gente.length)} />
              <g transform={`rotate(${((i + 0.5) * 360) / gente.length}) translate(${-ancho / 2} ${-98 - alto / 2})`}>
                {persona.avatar ? (
                  <Avatar avatar={persona.avatar} vista="cara" alto={alto} />
                ) : (
                  <text x={ancho / 2} y={alto * 0.75} textAnchor="middle" fontSize={alto * 0.8}>
                    {[...persona.nombre][0].toUpperCase()}
                  </text>
                )}
              </g>
            </g>
          ))}
        </g>
        <circle r="22" fill="#17302b" />
        <circle r="14" fill="#fffdf9" />
      </svg>
      <span className="rueda-flecha" />
    </div>
  )
}

export default Rueda
