import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'

function InicioPage() {
  const { usuaria, cerrarSesion } = useAuth()

  return (
    <section>
      <header className="cabecera">
        <h1>viAppxiños</h1>
        <button type="button" className="secundario" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </header>
      <div className="saludo">
        {usuaria.avatar && <Avatar avatar={usuaria.avatar} alto={112} parpadea />}
        <div>
          <p>Hola, {usuaria.nombre} 👋</p>
          <Link to="/personaje">{usuaria.avatar ? 'Cambiar mi personaje' : 'Crea tu personaje'}</Link>
        </div>
      </div>
      <p>Aquí aparecerán tus viajes.</p>
    </section>
  )
}

export default InicioPage
