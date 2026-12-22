import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'

// Carga una ruta de la API al entrar en la pantalla. 'recargar' la vuelve a pedir
// sin quitar lo que ya se ve; también al volver a la app, por si alguien ha cambiado algo.
// 'cambiar' retoca los datos en pantalla sin esperar al servidor.
export function useDatos(ruta) {
  const { pedir } = useAuth()
  const [estado, setEstado] = useState({ datos: null, error: null })
  const [vez, setVez] = useState(0)

  useEffect(() => {
    let cancelado = false
    pedir(ruta)
      .then((datos) => {
        if (!cancelado) setEstado({ datos, error: null })
      })
      .catch((error) => {
        if (!cancelado) setEstado((anterior) => ({ ...anterior, error }))
      })
    return () => {
      cancelado = true
    }
  }, [pedir, ruta, vez])

  const recargar = useCallback(() => setVez((n) => n + 1), [])
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') recargar()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [recargar])

  const cambiar = useCallback(
    (cambio) => setEstado((anterior) => ({ datos: cambio(anterior.datos), error: null })),
    [],
  )
  return { ...estado, recargar, cambiar }
}
