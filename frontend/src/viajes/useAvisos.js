import { useCallback } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { useDatos } from './useDatos.js'

// Notificaciones pendientes. Como todo lo de useDatos, se ponen al día al volver a la app.
export function useAvisos() {
  const { pedir } = useAuth()
  const { datos, error, recargar, cambiar } = useDatos('/avisos')

  // Se quitan al momento; si no se ha podido guardar, vuelven a salir al recargar.
  const marcarVistos = useCallback(
    async (vistos) => {
      const ids = vistos.map(({ id }) => id)
      cambiar(({ avisos }) => ({ avisos: avisos.filter(({ id }) => !ids.includes(id)) }))
      await pedir('/avisos/vistos', { method: 'POST', body: { ids } })
    },
    [pedir, cambiar],
  )
  return { avisos: datos?.avisos, error, recargar, marcarVistos }
}
