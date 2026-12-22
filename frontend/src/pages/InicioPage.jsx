import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import { cuentaAtras, haTerminado, rango } from '../viajes/fechas.js'
import { useDatos } from '../viajes/useDatos.js'

function TarjetaViaje({ viaje }) {
  return (
    <li>
      <Link className={`tarjeta tarjeta-viaje ${haTerminado(viaje) ? 'terminado' : ''}`} to={`/viajes/${viaje.id}`}>
        <h3>{viaje.nombre}</h3>
        <p>{viaje.destino}</p>
        <p>{rango(viaje.fecha_inicio, viaje.fecha_fin)}</p>
        <p className="tarjeta-pie">
          <span className="etiqueta">{cuentaAtras(viaje)}</span>
          <span className="suave">
            {viaje.participantes} {viaje.participantes === 1 ? 'persona' : 'personas'}
          </span>
        </p>
      </Link>
    </li>
  )
}

function InicioPage() {
  const { usuaria, cerrarSesion } = useAuth()
  const { datos, error, recargar } = useDatos('/viajes')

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
          <p className="enlaces">
            <Link to="/personaje">{usuaria.avatar ? 'Cambiar mi personaje' : 'Crea tu personaje'}</Link>
            <Link to="/cuenta">Mi cuenta</Link>
          </p>
        </div>
      </div>

      <h2>Mis viajes</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.viajes.length === 0 && (
        <p>Todavía no tienes ningún viaje. Crea el primero o únete a uno con un código.</p>
      )}
      {datos?.viajes.length > 0 && (
        <ul className="lista-viajes">
          {datos.viajes.map((viaje) => (
            <TarjetaViaje key={viaje.id} viaje={viaje} />
          ))}
        </ul>
      )}
      <div className="botones">
        <Link className="boton" to="/viajes/nuevo">
          Nuevo viaje
        </Link>
        <Link className="boton secundario" to="/unirse">
          Tengo un código
        </Link>
      </div>
    </section>
  )
}

export default InicioPage
