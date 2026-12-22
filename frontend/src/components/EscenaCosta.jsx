// Ilustración decorativa en pixel art: una ría gallega en tonos verdes.
// La rejilla es de 160 x 100 píxeles; el horizonte está en y = 64.
const ANCHO = 160
const HORIZONTE = 64

const COLORES = {
  w: '#f4f3e4', // blanco cálido
  s: '#c3d3c4', // sombra del blanco
  g: '#2f7a64', // franja del faro
  v: '#225c4c', // sombra de la franja
  d: '#12332e', // verde casi negro
  y: '#f6dc8c', // luz
}

const FARO = [
  '....d....',
  '...ddd...',
  '..ddddd..',
  '...yyd...',
  '...yyd...',
  '...yyd...',
  '.ddddddd.',
  '...wws...',
  '...wws...',
  '...wws...',
  '..ggggv..',
  '..ggggv..',
  '..ggggv..',
  '..wwwss..',
  '..wdwss..',
  '..wdwss..',
  '..wwwss..',
  '..ggggv..',
  '..ggggv..',
  '..ggggv..',
  '.wwwwsss.',
  '.wwwwsss.',
  '.wwddsss.',
  '.wwddsss.',
  'ddddddddd',
]

const VELERO = [
  '.......d.......',
  '......wd.......',
  '......wds......',
  '.....wwds......',
  '.....wwdss.....',
  '....wwwdss.....',
  '....wwwdsss....',
  '...wwwwdsss....',
  '...wwwwdssss...',
  '..wwwwwdssss...',
  '..wwwwwdsssss..',
  '.......d.......',
  'ddddddddddddddd',
  '.ggggggggggggv.',
  '..gggggggggvv..',
]

// Une los píxeles seguidos del mismo color en un solo <rect>.
function Sprite({ dibujo, x, y }) {
  return dibujo.flatMap((fila, j) =>
    [...fila.matchAll(/([a-z])\1*/g)].map((tramo) => (
      <rect
        key={`${tramo.index}-${j}`}
        x={x + tramo.index}
        y={y + j}
        width={tramo[0].length}
        height="1"
        fill={COLORES[tramo[1]]}
      />
    )),
  )
}

function Disco({ cx, cy, radio, color }) {
  return Array.from({ length: radio * 2 }, (_, i) => {
    const dy = i - radio + 0.5
    const medio = Math.round(Math.sqrt(radio * radio - dy * dy))
    return (
      <rect key={i} x={cx - medio} y={cy - radio + i} width={medio * 2} height="1" fill={color} />
    )
  })
}

// Bloques [x, y, ancho, alto] del mismo color
function Bloques({ lista, color }) {
  return lista.map(([x, y, ancho, alto]) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={ancho} height={alto} fill={color} />
  ))
}

// Silueta de monte: altura(x) da el perfil y se dibuja en escalones de 1 píxel.
function Monte({ altura, base, color }) {
  let d = `M0 ${base}`
  for (let x = 0; x < ANCHO; x += 1) {
    d += `V${base - Math.max(0, Math.round(altura(x)))}H${x + 1}`
  }
  return <path d={`${d}V${base}Z`} fill={color} />
}

// Pino por pisos, con la punta en y - alto
function Pino({ x, y, alto, color }) {
  return Array.from({ length: alto }, (_, i) => {
    const medio = Math.floor(i / 4) + (i % 4 > 1 ? 1 : 0)
    return (
      <rect key={i} x={x - medio} y={y - alto + i} width={medio * 2 + 1} height="1" fill={color} />
    )
  })
}

const lejano = (x) => 8 + 4 * Math.sin(x / 17 + 1) + 2 * Math.sin(x / 6)
const medio = (x) => 19 - x / 5 + 3 * Math.sin(x / 9) + Math.sin(x / 3)
const cabo = (x) => (x < 98 ? 0 : Math.min(44, (x - 98) * 1.6 + 2 * Math.sin(x / 2)) + (x > 126 ? 2 * Math.sin(x / 7) : 0))
const orilla = (x) => 15 - x / 3 + 1.5 * Math.sin(x / 4)

function EscenaCosta() {
  return (
    <svg
      className="escena"
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMin slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Tramado: mezcla dos colores alternando píxeles, como en los juegos de 16 bits */}
        {[
          ['a', '#c6e2d1'],
          ['b', '#d9ebd6'],
          ['c', '#eef1d8'],
          ['m', '#3d8a78'],
        ].map(([id, color]) => (
          <pattern key={id} id={`tramado-${id}`} width="2" height="2" patternUnits="userSpaceOnUse">
            <path d="M0 0h1v1h-1zM1 1h1v1h-1z" fill={color} />
          </pattern>
        ))}
      </defs>

      {/* Cielo */}
      <rect width="160" height="64" fill="#b3d8c5" />
      <rect y="24" width="160" height="4" fill="url(#tramado-a)" />
      <rect y="28" width="160" height="36" fill="#c6e2d1" />
      <rect y="38" width="160" height="4" fill="url(#tramado-b)" />
      <rect y="42" width="160" height="22" fill="#d9ebd6" />
      <rect y="48" width="160" height="4" fill="url(#tramado-c)" />
      <rect y="52" width="160" height="12" fill="#eef1d8" />

      <Disco cx={76} cy={46} radio={9} color="#fbf3cd" />
      <Bloques
        color="#f1f6e6"
        lista={[[14, 30, 22, 1], [20, 29, 11, 1], [8, 34, 14, 1], [92, 33, 18, 1], [98, 32, 8, 1], [66, 44, 6, 1], [84, 49, 12, 1]]}
      />
      <Bloques
        color="#2c5a4e"
        lista={[[54, 36, 2, 1], [56, 37, 1, 1], [57, 36, 2, 1], [63, 40, 1, 1], [64, 41, 1, 1], [65, 40, 1, 1]]}
      />

      {/* Montes del fondo */}
      <Monte altura={lejano} base={HORIZONTE} color="#9cc7b2" />
      <Monte altura={medio} base={HORIZONTE} color="#6ba88f" />

      {/* Mar */}
      <rect y="64" width="160" height="36" fill="#4f9d8a" />
      <rect y="72" width="160" height="4" fill="url(#tramado-m)" />
      <rect y="76" width="160" height="24" fill="#3d8a78" />
      <Bloques
        color="#dfeccb"
        lista={[[66, 65, 20, 1], [70, 67, 14, 1], [67, 69, 9, 1], [79, 70, 6, 1], [72, 72, 8, 1], [70, 75, 4, 1], [77, 77, 4, 1]]}
      />
      <g className="escena-brillos">
        <Bloques
          color="#7fc0ab"
          lista={[[30, 68, 8, 1], [48, 73, 6, 1], [92, 69, 7, 1], [38, 80, 9, 1], [96, 78, 6, 1], [58, 88, 10, 1], [88, 91, 7, 1], [36, 93, 6, 1]]}
        />
      </g>

      <g className="escena-velero">
        <Sprite dibujo={VELERO} x={50} y={67} />
        <Bloques color="#2b6b5b" lista={[[51, 82, 13, 1], [54, 84, 8, 1]]} />
      </g>

      {/* Cabo con faro y pinos */}
      <Monte altura={cabo} base={100} color="#2f6f5c" />
      <Monte altura={(x) => cabo(x) - 4 - 2 * Math.sin(x / 3)} base={100} color="#235647" />
      <Sprite dibujo={FARO} x={131} y={32} />
      <Pino x={148} y={58} alto={15} color="#1b463b" />
      <Pino x={156} y={59} alto={19} color="#12332e" />
      <Pino x={123} y={61} alto={9} color="#1b463b" />

      {/* Orilla en primer plano */}
      <Monte altura={orilla} base={100} color="#12332e" />
      <Pino x={5} y={88} alto={27} color="#12332e" />
      <Pino x={15} y={91} alto={20} color="#12332e" />
      <Pino x={24} y={95} alto={13} color="#12332e" />
    </svg>
  )
}

export default EscenaCosta
