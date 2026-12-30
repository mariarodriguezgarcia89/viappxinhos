import { Link, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Icono from './Icono.jsx'

const DESTINOS = [
  { ruta: '/', nombre: 'Viajes', icono: 'maleta', activa: (en) => en === '/' || /^\/(unirse|viajes\/(?!nuevo$))/.test(en) },
  { ruta: '/viajes/nuevo', nombre: 'Nuevo', icono: 'mas', activa: (en) => en === '/viajes/nuevo' },
  { ruta: '/cuenta', nombre: 'Perfil', icono: 'persona', activa: (en) => en === '/cuenta' },
]
// Pantallas con sus propios botones abajo o que se ven también sin sesión
const SIN_BARRA = ['/personaje', '/login', '/registro', '/privacidad', '/aviso-legal']

function BarraInferior() {
  const { usuaria } = useAuth()
  const { pathname } = useLocation()
  if (!usuaria || SIN_BARRA.includes(pathname) || /\/(grito|ruleta|premios)$/.test(pathname)) return null

  return (
    <nav className="barra" aria-label="Principal">
      {DESTINOS.map(({ ruta, nombre, icono, activa }) => (
        <Link key={ruta} to={ruta} aria-current={activa(pathname) ? 'page' : undefined}>
          <Icono nombre={icono} />
          {nombre}
        </Link>
      ))}
    </nav>
  )
}

export default BarraInferior
