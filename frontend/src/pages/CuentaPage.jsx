import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import RutaProtegida from '../auth/RutaProtegida.jsx'
import CampoContrasena from '../components/CampoContrasena.jsx'
import { FilaNotificaciones } from '../components/Notificaciones.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import Avatar from '../avatar/Avatar.jsx'
import { useEnvio } from '../viajes/useEnvio.js'

function BorrarCuenta({ onBorrada }) {
  const { pedir } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const [password, setPassword] = useState('')
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    await pedir('/auth/yo', { method: 'DELETE', body: { password } })
    onBorrada()
  })

  if (!abierto) {
    return (
      <button type="button" className="fila fila-peligro" onClick={() => setAbierto(true)}>
        <Icono nombre="papelera" />
        Borrar mi cuenta
      </button>
    )
  }
  return (
    <form className="tarjeta" onSubmit={enviar} aria-label="Borrar mi cuenta">
      <p>
        <strong>No se puede deshacer.</strong> Al borrar tu cuenta:
      </p>
      <ul>
        <li>Se borran tus datos, tu personaje y los viajes en los que solo estás tú.</li>
        <li>Los viajes compartidos siguen para el resto, con lo que añadiste pero sin tu nombre.</li>
        <li>Los viajes compartidos que creaste pasan a la persona que lleve más tiempo en cada uno.</li>
      </ul>
      <CampoContrasena
        id="borrar-password"
        etiqueta="Escribe tu contraseña para confirmarlo"
        valor={password}
        onChange={setPassword}
        error={campos.password}
        autoFocus
      />
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button
          type="button"
          className="secundario"
          onClick={() => {
            setPassword('')
            setAbierto(false)
          }}
        >
          Cancelar
        </button>
        <button type="submit" className="peligro" disabled={enviando}>
          {enviando ? 'Borrando…' : 'Borrar para siempre'}
        </button>
      </div>
    </form>
  )
}

function Cuenta({ onBorrada }) {
  const { usuaria, cerrarSesion } = useAuth()
  const desde = { desde: '/cuenta' }
  return (
    <section className="cuenta">
      <header className="portada">
        <Paisaje />
        {usuaria.avatar && <Avatar avatar={usuaria.avatar} vista="cuerpo" parpadea />}
      </header>
      <h1>{usuaria.nombre}</h1>
      <p className="suave">{usuaria.email}</p>
      <nav className="filas" aria-label="Mi cuenta">
        <Link className="fila" to="/personaje" state={desde}>
          <Icono nombre="persona" />
          {usuaria.avatar ? 'Cambiar mi personaje' : 'Crear mi personaje'}
        </Link>
        <Link className="fila" to="/privacidad" state={desde}>
          <Icono nombre="escudo" />
          Privacidad
        </Link>
        <Link className="fila" to="/aviso-legal" state={desde}>
          <Icono nombre="documento" />
          Aviso legal
        </Link>
      </nav>
      <FilaNotificaciones />
      <button type="button" className="fila" onClick={cerrarSesion}>
        <Icono nombre="salir" />
        Cerrar sesión
      </button>
      <BorrarCuenta onBorrada={onBorrada} />
    </section>
  )
}

// Protege su propia ruta para poder despedirse cuando ya no hay sesión.
function CuentaPage() {
  const { cerrarSesion } = useAuth()
  const [borrada, setBorrada] = useState(false)

  if (borrada) {
    return (
      <section>
        <h1>Cuenta borrada</h1>
        <p role="status">Hemos borrado tu cuenta de viAppxiños. ¡Buen viaje!</p>
        <Link className="boton" to="/registro">
          Crear otra cuenta
        </Link>
      </section>
    )
  }
  return (
    <RutaProtegida vuelta="/">
      <Cuenta
        onBorrada={() => {
          setBorrada(true)
          cerrarSesion()
        }}
      />
    </RutaProtegida>
  )
}

export default CuentaPage
