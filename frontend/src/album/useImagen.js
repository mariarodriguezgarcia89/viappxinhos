import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { leer } from '../conexion/guardado.js'

// Una foto del álbum no cambia nunca: si ya está en el dispositivo, no se vuelve a pedir.
export const traerFoto = async (pedir, ruta) => (await leer(ruta))?.valor ?? (await pedir(ruta, { comoBlob: true }))

// { url, blob, error }. Con ruta null no pide nada: así las miniaturas esperan a que se vayan a ver.
export function useImagen(ruta) {
  const { pedir } = useAuth()
  const [imagen, setImagen] = useState({})
  useEffect(() => {
    if (!ruta) return
    let cancelado = false
    let url
    traerFoto(pedir, ruta)
      .then((blob) => {
        if (cancelado) return
        url = URL.createObjectURL(blob)
        setImagen({ ruta, url, blob })
      })
      .catch((err) => !cancelado && setImagen({ ruta, error: err.message }))
    return () => {
      cancelado = true
      if (!url) return
      URL.revokeObjectURL(url)
      setImagen({}) // por si se vuelve a esta foto antes de que llegue la otra
    }
  }, [pedir, ruta])
  return imagen.ruta === ruta ? imagen : {}
}
