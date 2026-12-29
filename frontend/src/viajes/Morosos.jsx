import { useMemo } from 'react'
import { Link } from 'react-router'
import Avatar from '../avatar/Avatar.jsx'
import { pintar, trazos } from '../avatar/lienzo.js'
import { completar } from '../avatar/piezas.js'
import Icono from '../components/Icono.jsx'
import { enEuros } from './dinero.js'
import { loQueDice, rinconDeMorosos } from './morosos.js'

const HILO = '#fffdf9'
const ARANA = '#17302b'
const hilo = (d) => ({ d, c: HILO, g: 1.2 })

// Telaraña de esquina: radios que salen de un punto y tres vueltas de hilo que cuelgan entre ellos
function telarana(x, y, largo, hacia) {
  const radios = [0, 0.2, 0.5, 0.8, 1].map((t) => [Math.cos((t * Math.PI) / 2) * hacia, Math.sin((t * Math.PI) / 2)])
  const punto = ([dx, dy], cuanto) => `${(x + dx * largo * cuanto).toFixed(1)} ${(y + dy * largo * cuanto).toFixed(1)}`
  const vueltas = [0.35, 0.62, 0.9].flatMap((cuanto) =>
    radios.slice(1).map((radio, i) => {
      const medio = [(radio[0] + radios[i][0]) / 2, (radio[1] + radios[i][1]) / 2]
      return hilo(`M${punto(radios[i], cuanto)} Q${punto(medio, cuanto * 0.8)} ${punto(radio, cuanto)}`)
    }),
  )
  return [...radios.map((radio) => hilo(`M${x} ${y} L${punto(radio, 1)}`)), ...vueltas]
}
const arana = (x, y, techo) => [
  hilo(`M${x} ${techo} V${y}`),
  ...[-1, 1].flatMap((lado) =>
    [-5, -1, 3, 7].map((dy) => ({
      d: `M${x} ${y + 4} L${x + lado * 5} ${y + 4 + dy / 2} L${x + lado * 8} ${y + 4 + dy}`,
      c: ARANA,
      g: 1.1,
    })),
  ),
  { d: `M${x} ${y + 1} V${y + 2}`, c: ARANA, g: 4 },
  { d: `M${x} ${y + 6} V${y + 7}`, c: ARANA, g: 7 },
]

function Dibujo({ formas, ancho, alto, escala = 1, className }) {
  const dibujo = useMemo(() => trazos(pintar(formas, { x: 0, y: 0, ancho, alto, pixel: 1 })), [formas, ancho, alto])
  return (
    <svg
      className={className}
      viewBox={`0 0 ${ancho} ${alto}`}
      width={ancho * escala}
      height={alto * escala}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {dibujo.map(([color, d]) => (
        <path key={color} fill={color} d={d} />
      ))}
    </svg>
  )
}

const DEL_RINCON = [...telarana(0, 0, 52, 1), ...arana(38.5, 44, 0)]
// Por encima del personaje, sin encoger con él: cuanto más pequeño, más atrapado. Cuelgan de los
// hombros y, si debe bastante, también de la cadera.
const ENCIMA = Object.fromEntries(
  [
    [1, 183],
    [2, 122],
    [3, 61],
  ].map(([nivel, alto]) => {
    const largo = 26 + alto * 0.2
    const [centro, lado] = [alto / 4, alto * 0.13]
    return [
      nivel,
      [
        ...telarana(centro + lado, alto * 0.32, largo, -1),
        ...(nivel > 1 ? telarana(centro - lado, alto * 0.55, largo * 0.8, 1) : []),
      ],
    ]
  }),
)

const nombres = new Intl.ListFormat('es', { type: 'conjunction' })

// Quien debe dinero encoge y cría telarañas; quien más ha puesto se lo mira con mala cara.
function Morosos({ viaje, saldos, yo }) {
  const { morosos, resto, cobra } = rinconDeMorosos(viaje.participantes, saldos)
  if (morosos.length === 0) return null
  const soyYo = morosos.some(({ persona }) => persona.id === yo)

  return (
    <section className="morosos" aria-labelledby="morosos-titulo">
      <h2 id="morosos-titulo">El rincón de la morosidad</h2>
      <div className="morosos-escena">
        <Dibujo formas={DEL_RINCON} ancho={60} alto={75} escala={2} className="morosos-telarana" />
        {cobra && <p className="morosos-bocadillo">{loQueDice(morosos)}</p>}
        <ul>
          {morosos.map(({ persona, debe, nivel, alto }) => (
            <li key={persona.id} data-nivel={nivel}>
              <span className="moroso">
                <Avatar avatar={{ ...completar(persona.avatar), cejas: 'altas', boca: 'triste' }} vista="cuerpo" alto={alto} />
                <Dibujo formas={ENCIMA[nivel]} ancho={Math.ceil(alto / 2)} alto={alto} />
              </span>
              <span className="morosos-nombre">{persona.id === yo ? 'Tú' : persona.nombre}</span>
              <strong>{enEuros(debe)}</strong>
            </li>
          ))}
        </ul>
        {cobra && (
          <div className="morosos-cobra">
            <Avatar avatar={{ ...completar(cobra.avatar), cejas: 'enfado', boca: 'seria' }} vista="cuerpo" alto={244} />
            <span className="morosos-nombre">{cobra.id === yo ? 'Tú' : cobra.nombre}</span>
          </div>
        )}
      </div>
      {resto > 0 && <p className="suave">{resto === 1 ? 'Y debe una persona más.' : `Y deben ${resto} personas más.`}</p>}
      {soyYo ? (
        <p>Paga y vuelves a tu tamaño.</p>
      ) : (
        <Link className="boton secundario" to={`/viajes/${viaje.id}/grito`}>
          <Icono nombre="megafono" />
          Reclamar a gritos
          <span className="solo-lector"> a {nombres.format(morosos.map(({ persona }) => persona.nombre))}</span>
        </Link>
      )}
    </section>
  )
}

export default Morosos
