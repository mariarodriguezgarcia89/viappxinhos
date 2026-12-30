import { useState } from 'react'

const CLAVE = 'viappxinhos.planes'

// 'dias', 'completo' o 'mapa'. Se recuerda en el dispositivo si se prefiere por días o de un tirón.
export function useVista() {
  const [planes, setPlanes] = useState(() => (localStorage.getItem(CLAVE) === 'completo' ? 'completo' : 'dias'))
  const [enMapa, setEnMapa] = useState(false)
  function ver(vista) {
    setEnMapa(vista === 'mapa')
    if (vista === 'mapa') return
    localStorage.setItem(CLAVE, vista)
    setPlanes(vista)
  }
  return { planes, enMapa, ver }
}
