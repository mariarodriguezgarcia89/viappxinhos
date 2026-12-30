import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import { OfrecerNotificaciones } from '../components/Notificaciones.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { useLlevarProximos } from '../conexion/llevar.js'
import Paisaje from '../dibujo/Paisaje.jsx'
import Foto from '../fotos/Foto.jsx'
import { leerFoto } from '../fotos/propias.js'
import Avisos from '../viajes/Avisos.jsx'
import Cancelaciones from '../viajes/Cancelaciones.jsx'
import { cuentaAtras, haTerminado, rango } from '../viajes/fechas.js'
import { useDatos } from '../viajes/useDatos.js'

// De fondo, el dibujo o la foto que haya puesto cada cual.
function Saludo({ usuaria }) {
  const { guardarPortada } = useAuth()
  const entrada = useRef(null)
  const [estado, setEstado] = useState({ guardando: false, error: '' })

  async function cambiar(preparar) {
    setEstado({ guardando: true, error: '' })
    try {
      await guardarPortada(await preparar())
      setEstado({ guardando: false, error: '' })
    } catch (err) {
      setEstado({ guardando: false, error: err.message })
    }
  }
  function abrir(event) {
    const archivo = event.target.files[0]
    event.target.value = ''
    if (archivo) cambiar(async () => (await leerFoto(archivo)).blob)
  }

  return (
    <>
      <header className="portada saludo">
        <Foto foto={usuaria.portada && { id: usuaria.portada }} ruta="/auth/yo/portada">
          <Paisaje />
        </Foto>
        <div className="portada-botones">
          <input ref={entrada} type="file" accept="image/*" hidden onChange={abrir} aria-label="Foto de la cabecera" />
          {usuaria.portada && (
            <button
              type="button"
              className="secundario solo-icono"
              disabled={estado.guardando}
              onClick={() => cambiar(() => null)}
              aria-label="Quitar mi foto de la cabecera"
            >
              <Icono nombre="papelera" />
            </button>
          )}
          <button
            type="button"
            className="secundario solo-icono"
            disabled={estado.guardando}
            onClick={() => entrada.current.click()}
            aria-label="Poner una foto mía en la cabecera"
          >
            <Icono nombre="camara" />
          </button>
        </div>
        <Link className="saludo-personaje" to="/personaje">
          {usuaria.avatar ? (
            <Avatar avatar={usuaria.avatar} alto={112} parpadea />
          ) : (
            <span className="sin-avatar">
              <Icono nombre="persona" tam={48} />
            </span>
          )}
          <span className="saludo-editar">
            <Icono nombre="lapiz" />
            <span className="solo-lector">{usuaria.avatar ? 'Cambiar mi personaje' : 'Crear mi personaje'}</span>
          </span>
        </Link>
        <div className="bocadillo">
          <h1>¡Hola, {usuaria.nombre}!</h1>
          <p>{usuaria.avatar ? '¿A dónde vamos?' : 'Toca aquí abajo y crea tu personaje.'}</p>
        </div>
      </header>
      {estado.error && (
        <p role="alert" className="error">
          {estado.error}
        </p>
      )}
    </>
  )
}

function TarjetaViaje({ viaje }) {
  return (
    <li>
      <Link className={`tarjeta tarjeta-viaje ${haTerminado(viaje) ? 'terminado' : ''}`} to={`/viajes/${viaje.id}`}>
        <div className="tarjeta-dibujo">
          <Foto foto={viaje.foto} viajeId={viaje.id} conCredito={false}>
            <Paisaje id={viaje.id} />
          </Foto>
          <div className="sobre-foto">
            <span className="etiqueta">{cuentaAtras(viaje)}</span>
            <h3>{viaje.nombre}</h3>
            <span>{viaje.destino}</span>
          </div>
        </div>
        <p className="dato">
          <Icono nombre="calendario" /> {rango(viaje.fecha_inicio, viaje.fecha_fin)}
        </p>
        <p className="dato">
          <Icono nombre="grupo" /> {viaje.participantes} {viaje.participantes === 1 ? 'persona' : 'personas'}
        </p>
      </Link>
    </li>
  )
}

function InicioPage() {
  const { usuaria } = useAuth()
  const { datos, error, recargar } = useDatos('/viajes')
  const hecho = useLocation().state?.hecho // al volver de borrar un viaje o de bajarse de él
  useLlevarProximos(datos?.viajes)

  return (
    <section>
      <Saludo usuaria={usuaria} />
      {hecho && (
        <p className="hecho" role="status">
          <Icono nombre="hecho" />
          {hecho}
        </p>
      )}
      <OfrecerNotificaciones />
      <Cancelaciones />
      <Avisos />

      <h2>Mis viajes</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.viajes.length === 0 && (
        <Vacio icono="maleta">Todavía no tienes ningún viaje. Crea el primero o únete a uno con un código.</Vacio>
      )}
      {datos?.viajes.length > 0 && (
        <ul className="lista-viajes">
          {datos.viajes.map((viaje) => (
            <TarjetaViaje key={viaje.id} viaje={viaje} />
          ))}
        </ul>
      )}
      <div className="losetas">
        <Link className="boton" to="/viajes/nuevo">
          <Icono nombre="mas" tam={36} />
          Nuevo viaje
        </Link>
        <Link className="boton secundario" to="/unirse">
          <Icono nombre="billete" tam={36} />
          Tengo un código
        </Link>
      </div>
    </section>
  )
}

export default InicioPage
