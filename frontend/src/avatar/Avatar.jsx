import { memo, useEffect, useMemo, useState } from 'react'
import { VISTAS, dibujar } from './piezas.js'

const pintarTrazos = (trazos) => trazos.map(([color, d]) => <path key={color} fill={color} d={d} />)

const PASOS = 8
const DURACION = 90 // milisegundos por dibujo

// Va pasando los dibujos de la zancada. Quien pide menos movimiento ve el personaje quieto.
function useZancada(anda) {
  const [cual, setCual] = useState(0)
  useEffect(() => {
    if (!anda || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const reloj = setInterval(() => setCual((n) => (n + 1) % PASOS), DURACION)
    return () => clearInterval(reloj)
  }, [anda])
  return cual
}

const SIN_CAMBIOS = []

// Personaje pixel art. Es decorativo: el nombre siempre va escrito al lado. 'vista' es el trozo que
// se ve ('retrato', 'cara' o 'cuerpo'). "alto" tiene que ser múltiplo del alto de la vista (112, 50
// y 244 píxeles) para que cada píxel del dibujo salga nítido. 'cambios' es lo
// que le pasa en el viaje (cambios.js).
function Avatar({ avatar, vista = 'retrato', alto, parpadea = false, anda = false, cambios = SIN_CAMBIOS }) {
  const lista = cambios.join() // un texto, para no redibujar si la lista es igual
  const marco = VISTAS[vista]
  const altura = alto ?? marco.alto
  const quieto = useMemo(() => dibujar(avatar, { vista, parpados: parpadea, cambios: lista.split(',') }), [avatar, vista, parpadea, lista])
  const zancada = useMemo(
    () =>
      anda ? Array.from({ length: PASOS }, (_, i) => dibujar(avatar, { vista: 'cuerpo', paso: i / PASOS, cambios: lista.split(',') }).dibujo) : null,
    [avatar, anda, lista],
  )
  const cual = useZancada(anda)
  return (
    <svg
      className="avatar"
      viewBox={`0 0 ${marco.ancho} ${marco.alto}`}
      width={(altura * marco.ancho) / marco.alto}
      height={altura}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {pintarTrazos(zancada ? zancada[cual] : quieto.dibujo)}
      {parpadea && !anda && <g className="avatar-parpados">{pintarTrazos(quieto.parpados)}</g>}
    </svg>
  )
}

export default memo(Avatar)
