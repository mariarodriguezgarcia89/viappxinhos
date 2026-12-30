import { Bloques, Disco, Monte, Pino, Velero } from './formas.jsx'

const onda = (alto, largo, fase = 0) => (x) => alto * Math.sin(x / largo + fase)
const pico = (centro, alto, caida) => (x) => alto - Math.abs(x - centro) * caida + 1.5 * Math.sin(x / 2)
const Cielo = ({ abajo = '#eef1d8' }) => (
  <>
    <rect width="160" height="80" fill="#b3d8c5" />
    <rect y="16" width="160" height="64" fill="#c6e2d1" />
    <rect y="28" width="160" height="52" fill="#d9ebd6" />
    <rect y="38" width="160" height="42" fill={abajo} />
  </>
)
const Nubes = () => (
  <Bloques color="#f6faf1" lista={[[12, 11, 22, 2], [18, 9, 11, 2], [104, 17, 24, 2], [110, 15, 12, 2], [66, 7, 12, 1]]} />
)

function Costa() {
  return (
    <>
      <Cielo />
      <Nubes />
      <Disco cx={58} cy={34} radio={8} color="#fbf3cd" />
      <Monte altura={(x) => 9 + onda(4, 15, 1)(x) + onda(1.5, 5)(x)} base={48} color="#9cc7b2" />
      <Monte altura={(x) => x / 7 - 5 + onda(3, 8)(x)} base={48} color="#6ba88f" />
      <rect y="48" width="160" height="32" fill="#4f9d8a" />
      <rect y="60" width="160" height="20" fill="#3d8a78" />
      <Bloques color="#dfeccb" lista={[[50, 49, 17, 1], [54, 51, 11, 1], [52, 53, 7, 1], [57, 56, 5, 1]]} />
      <Bloques color="#7fc0ab" lista={[[14, 55, 8, 1], [76, 58, 7, 1], [30, 66, 9, 1], [120, 54, 8, 1], [70, 70, 10, 1]]} />
      <Velero x={94} y={46} />
      <Monte altura={(x) => 4 + onda(2, 9)(x) + Math.max(0, (x - 125) / 3)} base={80} color="#12332e" />
      <Pino x={150} y={70} alto={24} color="#12332e" />
      <Pino x={139} y={73} alto={16} color="#12332e" />
    </>
  )
}

function Montana() {
  const grande = pico(52, 46, 0.85)
  const segunda = pico(112, 36, 0.7)
  return (
    <>
      <Cielo />
      <Nubes />
      <Disco cx={134} cy={26} radio={7} color="#fbf3cd" />
      <Monte altura={segunda} base={66} color="#f4f3e4" />
      <Monte altura={(x) => Math.min(segunda(x), 26 + onda(2, 1.7)(x))} base={66} color="#8dbba6" />
      <Monte altura={grande} base={66} color="#f4f3e4" />
      <Monte altura={(x) => Math.min(grande(x), 32 + onda(2.5, 1.5)(x))} base={66} color="#5f9a84" />
      <Monte altura={(x) => 19 + onda(4, 14, 2)(x)} base={80} color="#3d8a6f" />
      <Monte altura={(x) => 9 + onda(2.5, 11)(x)} base={80} color="#235647" />
      {[[10, 19], [21, 13], [78, 12], [98, 17], [109, 11], [145, 20], [154, 14]].map(([x, alto]) => (
        <Pino key={x} x={x} y={74} alto={alto} color="#12332e" />
      ))}
    </>
  )
}

// [x, ancho, alto, color]
const EDIFICIOS_LEJOS = [[4, 14, 26], [22, 10, 34], [40, 16, 24], [64, 12, 38], [84, 14, 28], [106, 10, 36], [122, 16, 25], [144, 12, 33]]
const EDIFICIOS = [
  [0, 16, 22, '#d8c79a'], [16, 14, 30, '#c98a63'], [30, 18, 18, '#e8e2c4'], [48, 13, 27, '#6f9f8e'], [61, 17, 20, '#d8c79a'],
  [78, 14, 33, '#e8e2c4'], [92, 16, 22, '#b9674a'], [108, 15, 28, '#6f9f8e'], [123, 17, 19, '#e8e2c4'], [140, 20, 26, '#c98a63'],
]

function Ciudad() {
  return (
    <>
      <Cielo abajo="#f3e6c0" />
      <Nubes />
      <Disco cx={82} cy={30} radio={9} color="#fbf3cd" />
      <Bloques color="#9cc7b2" lista={EDIFICIOS_LEJOS.map(([x, ancho, alto]) => [x, 70 - alto, ancho, alto])} />
      {EDIFICIOS.map(([x, ancho, alto, color]) => (
        <g key={x}>
          <rect x={x} y={70 - alto} width={ancho} height={alto} fill={color} />
          <rect x={x} y={68 - alto} width={ancho} height="2" fill="#7d4a35" />
          {Array.from({ length: Math.floor((alto - 4) / 6) * Math.floor((ancho - 2) / 5) }, (_, n) => {
            const columnas = Math.floor((ancho - 2) / 5)
            return (
              <rect
                key={n}
                x={x + 2 + (n % columnas) * 5}
                y={73 - alto + Math.floor(n / columnas) * 6}
                width="2"
                height="3"
                fill={(n + x) % 4 ? '#12332e' : '#f6dc8c'}
              />
            )
          })}
        </g>
      ))}
      <rect y="70" width="160" height="10" fill="#235647" />
      <Monte altura={onda(1, 5)} base={71} color="#235647" />
      {[8, 37, 72, 104, 133].map((x) => (
        <Disco key={x} cx={x} cy={69} radio={5} color="#2f7a64" />
      ))}
      <rect y="76" width="160" height="4" fill="#12332e" />
    </>
  )
}

function Campo() {
  return (
    <>
      <Cielo />
      <Nubes />
      <Disco cx={38} cy={28} radio={8} color="#fbf3cd" />
      <Monte altura={(x) => 16 + onda(6, 20)(x)} base={60} color="#9cc7b2" />
      <Monte altura={(x) => 16 + onda(6, 24, 3)(x)} base={68} color="#6ba88f" />
      <Monte altura={(x) => 17 + onda(5, 28, 1)(x)} base={80} color="#4f9476" />
      {Array.from({ length: 22 }, (_, i) => (
        <rect key={i} x={Math.round(74 + 9 * Math.sin(i / 5) - i * 0.6)} y={58 + i} width={2 + Math.round(i * 0.8)} height="1" fill="#e6d3a0" />
      ))}
      <Bloques color="#f4f3e4" lista={[[108, 48, 18, 12]]} />
      <Bloques color="#a9523f" lista={[[106, 46, 22, 2], [108, 44, 18, 2], [110, 42, 14, 2]]} />
      <Bloques color="#12332e" lista={[[115, 53, 4, 7], [110, 51, 2, 3], [122, 51, 2, 3]]} />
      <Monte altura={(x) => 6 + onda(2, 8)(x) - (x > 48 && x < 88 ? 9 : 0)} base={80} color="#235647" />
      {[[8, 20], [20, 14], [138, 15], [150, 22]].map(([x, alto]) => (
        <Pino key={x} x={x} y={76} alto={alto} color="#12332e" />
      ))}
    </>
  )
}

const PAISAJES = [() => <Costa />, () => <Montana />, () => <Ciudad />, () => <Campo />]
// Cada viaje tiene siempre el mismo dibujo, sacado de su id. Sin id, la costa.
const elegir = (id) => PAISAJES[[...(id ?? '')].reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % PAISAJES.length]

function Paisaje({ id, clase = 'paisaje' }) {
  return (
    <svg
      className={clase}
      viewBox="0 0 160 80"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {elegir(id)()}
    </svg>
  )
}

export default Paisaje
