import { useAuth } from '../auth/AuthContext.js'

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
      <p>Hola, {usuaria.nombre} 👋</p>
      <p>Aquí aparecerán tus viajes.</p>
    </section>
  )
}

export default InicioPage
