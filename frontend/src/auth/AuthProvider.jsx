import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../api.js'
import { renovarNotificaciones, soltarNotificaciones } from '../notificaciones.js'
import { AuthContext } from './AuthContext.js'

const CLAVE_TOKEN = 'viappxinhos.token'

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(CLAVE_TOKEN))
  const [usuaria, setUsuaria] = useState(null)
  // Solo hay que esperar si hay un token guardado que comprobar.
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem(CLAVE_TOKEN)))

  const guardarSesion = useCallback((datos) => {
    localStorage.setItem(CLAVE_TOKEN, datos.token)
    setToken(datos.token)
    setUsuaria(datos.usuaria)
  }, [])

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem(CLAVE_TOKEN)
    setToken(null)
    setUsuaria(null)
    soltarNotificaciones().catch(() => {})
  }, [])

  // Al abrir la app con un token guardado, se comprueba que sigue siendo válido.
  useEffect(() => {
    if (!token || usuaria) return
    let cancelado = false
    apiFetch('/auth/yo', { token })
      .then((datos) => {
        if (!cancelado) setUsuaria(datos.usuaria)
      })
      .catch((err) => {
        if (!cancelado && err.status === 401) cerrarSesion()
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [token, usuaria, cerrarSesion])

  const iniciarSesion = useCallback(
    async (email, password) => {
      guardarSesion(await apiFetch('/auth/login', { method: 'POST', body: { email, password } }))
    },
    [guardarSesion],
  )

  const registrarse = useCallback(
    async (datosRegistro) => {
      guardarSesion(await apiFetch('/auth/registro', { method: 'POST', body: datosRegistro }))
    },
    [guardarSesion],
  )

  // Petición a la API con la sesión puesta. Si ha caducado, se cierra y se vuelve al login.
  const pedir = useCallback(
    async (ruta, opciones) => {
      try {
        return await apiFetch(ruta, { ...opciones, token })
      } catch (err) {
        if (err.status === 401) cerrarSesion()
        throw err
      }
    },
    [token, cerrarSesion],
  )

  const hayUsuaria = Boolean(usuaria)
  useEffect(() => {
    if (hayUsuaria) renovarNotificaciones(pedir).catch(() => {})
  }, [hayUsuaria, pedir])

  const guardarAvatar = useCallback(
    async (avatar) => {
      const datos = await pedir('/auth/yo/avatar', { method: 'PUT', body: avatar })
      setUsuaria(datos.usuaria)
    },
    [pedir],
  )

  // Foto de la cabecera del inicio. null la quita.
  const guardarPortada = useCallback(
    async (blob) => {
      const datos = await pedir('/auth/yo/portada', blob ? { method: 'PUT', body: blob } : { method: 'DELETE' })
      setUsuaria((anterior) => ({ ...anterior, portada: datos.portada ?? null }))
    },
    [pedir],
  )

  const valor = useMemo(
    () => ({ usuaria, cargando, iniciarSesion, registrarse, cerrarSesion, pedir, guardarAvatar, guardarPortada }),
    [usuaria, cargando, iniciarSesion, registrarse, cerrarSesion, pedir, guardarAvatar, guardarPortada],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export default AuthProvider
