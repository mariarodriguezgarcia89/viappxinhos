// Piezas para dibujar escenas en pixel art. Cada unidad del SVG es un píxel.
const ANCHO = 160

const COLORES = {
  w: '#f4f3e4', // blanco cálido
  s: '#c3d3c4', // sombra del blanco
  g: '#2f7a64', // franja del faro
  v: '#225c4c', // sombra de la franja
  d: '#12332e', // verde casi negro
  y: '#f6dc8c', // luz
}

// Une los píxeles seguidos del mismo color en un solo <rect>.
export function Sprite({ dibujo, x, y }) {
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

export function Disco({ cx, cy, radio, color }) {
  return Array.from({ length: radio * 2 }, (_, i) => {
    const dy = i - radio + 0.5
    const medio = Math.round(Math.sqrt(radio * radio - dy * dy))
    return (
      <rect key={i} x={cx - medio} y={cy - radio + i} width={medio * 2} height="1" fill={color} />
    )
  })
}

// Bloques [x, y, ancho, alto] del mismo color
export function Bloques({ lista, color }) {
  return lista.map(([x, y, ancho, alto]) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={ancho} height={alto} fill={color} />
  ))
}

// Silueta de monte: altura(x) da el perfil y se dibuja en escalones de 1 píxel.
export function Monte({ altura, base, color }) {
  let d = `M0 ${base}`
  for (let x = 0; x < ANCHO; x += 1) {
    d += `V${base - Math.max(0, Math.round(altura(x)))}H${x + 1}`
  }
  return <path d={`${d}V${base}Z`} fill={color} />
}

// Pino por pisos, con la punta en y - alto
export function Pino({ x, y, alto, color }) {
  return Array.from({ length: alto }, (_, i) => {
    const medio = Math.floor(i / 4) + (i % 4 > 1 ? 1 : 0)
    return (
      <rect key={i} x={x - medio} y={y - alto + i} width={medio * 2 + 1} height="1" fill={color} />
    )
  })
}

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


export function Velero({ x, y }) {
  return (
    <g className="escena-velero">
      <Sprite dibujo={VELERO} x={x} y={y} />
      <Bloques color="#2b6b5b" lista={[[x + 1, y + 15, 13, 1], [x + 4, y + 17, 8, 1]]} />
    </g>
  )
}
