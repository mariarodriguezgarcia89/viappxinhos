// Ojo en pixel art, en una rejilla de 15 x 11: abierto si se ve lo escrito, cerrado si no.
const ABIERTO = [
  '...............',
  '....#######....',
  '..##.......##..',
  '.#....###....#.',
  '#....#####....#',
  '#....#####....#',
  '#....#####....#',
  '.#....###....#.',
  '..##.......##..',
  '....#######....',
]
const CERRADO = [
  '...............',
  '...............',
  '...............',
  '#.............#',
  '##...........##',
  '.###.......###.',
  '...#########...',
  '..#..#...#..#..',
  '.#...#...#...#.',
]
const trazo = (dibujo) =>
  dibujo
    .flatMap((fila, y) => [...fila.matchAll(/#+/g)].map((t) => `M${t.index} ${y}h${t[0].length}v1h-${t[0].length}z`))
    .join('')

// Enseña u oculta lo escrito. Va dentro del campo, a la derecha.
function BotonMostrar({ visible, onChange, que = 'la contraseña' }) {
  return (
    <button
      type="button"
      className="mostrar"
      aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${que}`}
      onClick={() => onChange(!visible)}
    >
      <svg viewBox="0 0 15 11" width="30" height="22" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
        <path d={trazo(visible ? ABIERTO : CERRADO)} fill="currentColor" />
      </svg>
    </button>
  )
}

export default BotonMostrar
