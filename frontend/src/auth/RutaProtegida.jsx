import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext.js'

// Solo deja pasar a usuarias con sesión; si no, las manda a /login
// y recuerda a qué página querían ir.
// Vale para un grupo de rutas (<Outlet>) o envolviendo una sola página (children).
function RutaProtegida({ children }) {
  const { usuaria, cargando } = useAuth()
  const location = useLocation()

  if (cargando) return <p role="status">Cargando…</p>
  if (!usuaria) return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  return children ?? <Outlet />
}

export default RutaProtegida
