import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { conCopia } from '../conexion/conexion.js'
import { leer } from '../conexion/guardado.js'

// El servidor gratuito tarda en despertar: pasado este tiempo se enseña lo guardado mientras llega
const PACIENCIA = 2500

// Carga una ruta de la API al entrar en la pantalla. 'recargar' la vuelve a pedir
// sin quitar lo que ya se ve; también al volver a la app o la conexión, por si alguien ha cambiado algo.
// 'cambiar' retoca los datos en pantalla sin esperar al servidor.
export function useDatos(ruta) {
  const { pedir } = useAuth()
  const [estado, setEstado] = useState({ datos: null, error: null })
  const [vez, setVez] = useState(0)

  useEffect(() => {
    let cancelado = false
    let hayRespuesta = false
    const reloj = setTimeout(async () => {
      const copia = await leer(ruta)
      if (!copia || cancelado || hayRespuesta) return
      conCopia('lenta', copia.cuando)
      setEstado((anterior) => (anterior.datos ? anterior : { datos: copia.valor, error: null }))
    }, PACIENCIA)
    pedir(ruta)
      .then((datos) => {
        if (!cancelado) setEstado({ datos, error: null })
      })
      .catch((error) => {
        if (!cancelado) setEstado((anterior) => ({ ...anterior, error }))
      })
      .finally(() => {
        hayRespuesta = true
        clearTimeout(reloj)
      })
    return () => {
      cancelado = true
      clearTimeout(reloj)
    }
  }, [pedir, ruta, vez])

  const recargar = useCallback(() => setVez((n) => n + 1), [])
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') recargar()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('online', recargar)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('online', recargar)
    }
  }, [recargar])

  const cambiar = useCallback(
    (cambio) => setEstado((anterior) => ({ datos: cambio(anterior.datos), error: null })),
    [],
  )
  return { ...estado, recargar, cambiar }
}
