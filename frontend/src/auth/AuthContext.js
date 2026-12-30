import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Sesión actual: { usuaria, cargando, iniciarSesion, registrarse, restablecer, cerrarSesion, pedir, guardarAvatar,
// guardarPortada, guardarNombre, cambiarContrasena }
export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth tiene que usarse dentro de <AuthProvider>')
  return contexto
}
