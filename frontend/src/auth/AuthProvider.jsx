import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../api.js'
import { conCopia, hayConexion } from '../conexion/conexion.js'
import { borrarBajo, guardar, leer, vaciar } from '../conexion/guardado.js'
import { renovarNotificaciones, soltarNotificaciones } from '../notificaciones.js'
import { AuthContext } from './AuthContext.js'

const CLAVE_TOKEN = 'viappxinhos.token'
const YO = '/auth/yo'

// Sin respuesta, o contesta el alojamiento porque la API está arrancando
const sinServidor = ({ status }) => status === 0 || status >= 502
// Lo que solo vale recién pedido
const seGuarda = (ruta) => !ruta.startsWith('/gritos') && !ruta.startsWith('/notificaciones')

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(CLAVE_TOKEN))
  const [usuaria, setUsuaria] = useState(null)
  // Solo hay que esperar si hay un token guardado que comprobar.
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem(CLAVE_TOKEN)))

  const [inicial] = useState(token)

  const guardarSesion = useCallback(async (datos) => {
    await vaciar() // por si lo guardado es de otra persona
    localStorage.setItem(CLAVE_TOKEN, datos.token)
    setToken(datos.token)
    setUsuaria(datos.usuaria)
  }, [])

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem(CLAVE_TOKEN)
    setToken(null)
    setUsuaria(null)
    vaciar()
    soltarNotificaciones().catch(() => {})
  }, [])

  // Al abrir la app con un token guardado, se comprueba que sigue siendo válido. Mientras tanto, o si no
  // hay conexión, se entra con lo guardado.
  useEffect(() => {
    if (!inicial) return
    let cancelado = false
    const sigue = () => !cancelado && localStorage.getItem(CLAVE_TOKEN) === inicial
    leer(YO).then((copia) => {
      if (!copia || !sigue()) return
      setUsuaria((actual) => actual ?? copia.valor.usuaria)
      setCargando(false)
    })
    apiFetch(YO, { token: inicial })
      .then((datos) => {
        if (sigue()) setUsuaria(datos.usuaria)
      })
      .catch((err) => {
        if (sigue() && err.status === 401) cerrarSesion()
        return leer(YO) // para no pasar por el login antes de haberla leído
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [inicial, cerrarSesion])

  useEffect(() => {
    if (usuaria) guardar(YO, { usuaria })
  }, [usuaria])

  const iniciarSesion = useCallback(
    async (email, password) => {
      await guardarSesion(await apiFetch('/auth/login', { method: 'POST', body: { email, password } }))
    },
    [guardarSesion],
  )

  const registrarse = useCallback(
    async (datosRegistro) => {
      await guardarSesion(await apiFetch('/auth/registro', { method: 'POST', body: datosRegistro }))
    },
    [guardarSesion],
  )

  // Contraseña nueva con el enlace del correo
  const restablecer = useCallback(
    async (codigo, password) => {
      await guardarSesion(await apiFetch('/auth/restablecer', { method: 'POST', body: { codigo, password } }))
    },
    [guardarSesion],
  )

  // Petición a la API con la sesión puesta. Si ha caducado, se cierra y se vuelve al login.
  // Lo que se lee queda guardado en el dispositivo y, si no se llega al servidor, se devuelve esa copia.
  // Con 'fresco', no: o contesta el servidor o falla.
  const pedir = useCallback(
    async (ruta, { fresco = false, ...opciones } = {}) => {
      const leyendo = !opciones.method || opciones.method === 'GET'
      try {
        const datos = await apiFetch(ruta, { ...opciones, token })
        hayConexion()
        // Si mientras tanto se ha cerrado la sesión, no se deja nada
        if (localStorage.getItem(CLAVE_TOKEN) === token) {
          if (leyendo && seGuarda(ruta)) await guardar(ruta, datos)
          if (opciones.method === 'DELETE') await borrarBajo(ruta)
        }
        return datos
      } catch (err) {
        // Si la sesión ya es otra (se ha cambiado la contraseña a la vez), esa sigue
        if (err.status === 401 && localStorage.getItem(CLAVE_TOKEN) === token) cerrarSesion()
        if (leyendo && err.status === 404) await borrarBajo(ruta)
        const copia = leyendo && !fresco && sinServidor(err) ? await leer(ruta) : null
        if (!copia) throw err
        conCopia('sin', copia.cuando)
        return copia.valor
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

  const guardarNombre = useCallback(
    async (nombre) => {
      const datos = await pedir('/auth/yo', { method: 'PATCH', body: { nombre } })
      setUsuaria(datos.usuaria)
    },
    [pedir],
  )

  // El token de antes deja de valer: el servidor manda otro para este dispositivo.
  const cambiarContrasena = useCallback(
    async (actual, password) => {
      const datos = await pedir('/auth/yo/contrasena', { method: 'PUT', body: { actual, password } })
      localStorage.setItem(CLAVE_TOKEN, datos.token)
      setToken(datos.token)
    },
    [pedir],
  )

  const valor = useMemo(
    () => ({
      usuaria,
      cargando,
      iniciarSesion,
      registrarse,
      restablecer,
      cerrarSesion,
      pedir,
      guardarAvatar,
      guardarPortada,
      guardarNombre,
      cambiarContrasena,
    }),
    [
      usuaria,
      cargando,
      iniciarSesion,
      registrarse,
      restablecer,
      cerrarSesion,
      pedir,
      guardarAvatar,
      guardarPortada,
      guardarNombre,
      cambiarContrasena,
    ],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export default AuthProvider
