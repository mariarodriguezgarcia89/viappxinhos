import { useSyncExternalStore } from 'react'

// Qué tal va la conexión: null si bien; 'lenta' o 'sin' si se está enseñando lo guardado.
// 'desde' es de cuándo es lo más antiguo que se ve.
let estado = null
const oyentes = new Set()

function poner(nuevo) {
  if (nuevo?.como === estado?.como && nuevo?.desde === estado?.desde) return
  estado = nuevo
  oyentes.forEach((avisar) => avisar())
}

export const hayConexion = () => poner(null)

export function conCopia(como, cuando) {
  const desde = estado?.desde && estado.desde < cuando ? estado.desde : cuando
  poner({ como: estado?.como === 'sin' ? 'sin' : como, desde })
}

window.addEventListener('offline', () => poner({ como: 'sin', desde: estado?.desde ?? null }))
if (!navigator.onLine) estado = { como: 'sin', desde: null }

export const useConexion = () =>
  useSyncExternalStore(
    (avisar) => {
      oyentes.add(avisar)
      return () => oyentes.delete(avisar)
    },
    () => estado,
  )
