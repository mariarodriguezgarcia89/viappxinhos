import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import GritoEnPantalla from './GritoEnPantalla.jsx'

const escribiendo = () => document.activeElement?.matches('textarea, select, input:not([type=radio], [type=checkbox])')

// Espera a que no se esté rellenando nada ni haya otra ventana abierta
async function aBuenasHoras() {
  while (escribiendo() || document.querySelector('dialog[open]')) await new Promise((listo) => setTimeout(listo, 700))
}

function Cola() {
  const { pedir } = useAuth()
  const [cola, setCola] = useState([])
  const vistos = useRef(new Set())

  useEffect(() => {
    let cancelado = false
    async function mirar() {
      if (document.visibilityState !== 'visible') return
      try {
        const { gritos } = await pedir('/gritos')
        const quedan = gritos.filter(({ id }) => !vistos.current.has(id))
        if (quedan.length === 0) return
        await aBuenasHoras()
        if (cancelado) return
        setCola((antes) => [
          ...antes,
          ...quedan.filter(({ id }) => !vistos.current.has(id) && !antes.some((grito) => grito.id === id)),
        ])
      } catch {
        // Sin conexión: saldrán la próxima vez
      }
    }
    // Lo dice el service worker cuando llega una notificación con la app abierta
    const alLlegar = ({ data }) => data?.novedad && mirar()
    mirar()
    document.addEventListener('visibilitychange', mirar)
    navigator.serviceWorker?.addEventListener('message', alLlegar)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', mirar)
      navigator.serviceWorker?.removeEventListener('message', alLlegar)
    }
  }, [pedir])

  // En el servidor, ver uno da por vistos los anteriores
  const quitar = useCallback(
    (gritos) => {
      for (const { id } of gritos) vistos.current.add(id)
      setCola((antes) => antes.filter(({ id }) => !vistos.current.has(id)))
      pedir(`/gritos/${gritos.at(-1).id}/visto`, { method: 'POST' }).catch(() => {})
    },
    [pedir],
  )
  const [primero] = cola
  const alAcabar = useCallback(() => quitar([primero]), [quitar, primero])

  if (!primero) return null
  return <GritoEnPantalla key={primero.id} grito={primero} onFin={alAcabar} onCerrar={() => quitar(cola)} />
}

// Los gritos que me han pegado, estés en la pantalla que estés.
function Gritos() {
  const { usuaria } = useAuth()
  return usuaria && <Cola key={usuaria.id} />
}

export default Gritos
