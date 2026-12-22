// Ilustración decorativa en pixel art: costa gallega con faro, velero, maleta y avión.
// Cada sprite es un dibujo de texto: una letra = un píxel de ese color ('.' = transparente).
const COLORES = {
  k: '#3b2a4a', // contorno
  w: '#ffffff',
  c: '#ffe3ea', // sombra de nube
  r: '#e0486a',
  p: '#ff9db0', // mofletes
  y: '#ffe08a',
  b: '#8fd3e8',
  t: '#c98a4b', // maleta
}

const FARO = [
  '......kk......',
  '.....krrk.....',
  '....krrrrk....',
  '...krrrrrrk...',
  '...kkkkkkkk...',
  '....kyyyyk....',
  '....kyyyyk....',
  '..kkkkkkkkkk..',
  '...kwwwwwwk...',
  '...kwwwwwwk...',
  '...krrrrrrk...',
  '...krrrrrrk...',
  '...kwwwwwwk...',
  '..kwwkwwkwwk..',
  '..kwpwkkwpwk..',
  '..kwwwwwwwwk..',
  '..krrrrrrrrk..',
  '..krrrrrrrrk..',
  '.kwwwwwwwwwwk.',
  '.kwwwwwwwwwwk.',
  '.kkkkkkkkkkkk.',
]

const VELERO = [
  '.........kk.........',
  '........kkwk........',
  '.......kwkwwk.......',
  '......kwwkwwwk......',
  '.....kwwwkwwwwk.....',
  '....kwwwwkwwwwwk....',
  '...kwwwwwkwwwwwwk...',
  '...kkkkkkkkkkkkkk...',
  '.........k..........',
  'kkkkkkkkkkkkkkkkkkkk',
  'krrrrrrrrrrrrrrrrrrk',
  '.krrrrkrrrrrrkrrrrk.',
  '.krrrpprkrrkrpprrrk.',
  '..krrrrrrkkrrrrrrk..',
  '...kkkkkkkkkkkkkk...',
]

const MALETA = [
  '...kkkkk...',
  '...k...k...',
  'kkkkkkkkkkk',
  'ktttttttttk',
  'kttktttkttk',
  'ktpttkttptk',
  'ktttttttttk',
  'kkkkkkkkkkk',
]

const AVION = [
  'kk......kk......',
  'kwk....kwk......',
  'kwwkkkkwwkkkk...',
  'krrwwwwwwwwbbk..',
  '.kwwwwwwwwwkwwk.',
  '..kkkkkwwkkkkk..',
  '......kwwk......',
  '.......kk.......',
]

const NUBE = [
  '.....wwww.......',
  '...wwwwwwwww....',
  '.wwwwwwwwwwwww..',
  'wwwwwwwwwwwwwwww',
  '..cccccccccccc..',
]

const GAVIOTA = ['kk.kk', '..k..']

// Une los píxeles seguidos del mismo color en un solo <rect>.
function Sprite({ dibujo, x = 0, y = 0 }) {
  const rects = dibujo.flatMap((fila, j) =>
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
  return <g>{rects}</g>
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

const OLAS = Array.from({ length: 16 }, (_, i) => i * 8 - 16)

function EscenaCosta() {
  return (
    <svg
      className="escena"
      viewBox="0 0 100 62"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {/* Sol con carita */}
      <Disco cx={26} cy={31} radio={13} color="#ffd98f" />
      <Disco cx={26} cy={31} radio={10} color="#ffbe55" />
      <Bloques lista={[[21, 28, 1, 2], [30, 28, 1, 2], [24, 31, 1, 1], [25, 32, 2, 1], [27, 31, 1, 1]]} color={COLORES.k} />
      <Bloques lista={[[19, 31, 2, 1], [31, 31, 2, 1]]} color={COLORES.r} />

      <g className="escena-nube">
        <Sprite dibujo={NUBE} x={3} y={12} />
        <Sprite dibujo={NUBE} x={58} y={17} />
      </g>
      <Sprite dibujo={GAVIOTA} x={46} y={24} />
      <Sprite dibujo={GAVIOTA} x={53} y={28} />
      <g className="escena-avion">
        <Bloques lista={[[28, 13, 2, 1], [33, 12, 2, 1], [38, 11, 2, 1]]} color={COLORES.w} />
        <Sprite dibujo={AVION} x={42} y={6} />
      </g>

      {/* Islas al fondo */}
      <Bloques lista={[[0, 36, 12, 4], [2, 34, 7, 2], [46, 37, 24, 3], [50, 35, 14, 2], [54, 33, 6, 2]]} color="#a98bc4" />

      {/* Mar */}
      <rect y="40" width="100" height="22" fill="#4fb3c8" />
      <rect y="46" width="100" height="16" fill="#3a9bb5" />
      <Bloques lista={[[18, 41, 16, 1], [21, 43, 10, 1], [23, 45, 6, 1]]} color="#ffd98f" />
      <Bloques lista={[[4, 43, 4, 1], [10, 49, 5, 1], [58, 44, 4, 1], [60, 51, 4, 1], [2, 53, 4, 1]]} color="#a5e0ea" />

      {/* Acantilado, faro y maleta */}
      <Bloques lista={[[76, 35, 24, 27], [66, 41, 10, 21], [64, 47, 2, 15], [62, 53, 2, 9]]} color="#7a5a78" />
      <Bloques lista={[[80, 42, 4, 1], [90, 46, 5, 1], [70, 48, 4, 1], [84, 52, 4, 1]]} color="#94708f" />
      <Bloques lista={[[75, 34, 25, 3], [64, 41, 12, 3]]} color="#6cc08b" />
      <Bloques lista={[[78, 37, 2, 1], [86, 37, 3, 1], [96, 37, 2, 1], [67, 44, 2, 1], [72, 44, 2, 1]]} color="#6cc08b" />
      <Sprite dibujo={FARO} x={82} y={14} />
      <Sprite dibujo={MALETA} x={65} y={34} />

      <g className="escena-velero">
        <Sprite dibujo={VELERO} x={36} y={39} />
      </g>

      {/* Olas en primer plano */}
      <g className="escena-ola">
        <rect x="-16" y="55" width="132" height="7" fill="#2b7f9c" />
        <Bloques lista={OLAS.map((x) => [x, 54, 4, 1])} color="#2b7f9c" />
        <Bloques lista={OLAS.map((x) => [x + 1, 53, 2, 1])} color="#a5e0ea" />
      </g>
    </svg>
  )
}

export default EscenaCosta
