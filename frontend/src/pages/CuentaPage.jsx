import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import { recordarEmail } from '../auth/sesion.js'
import RutaProtegida from '../auth/RutaProtegida.jsx'
import CampoContrasena from '../components/CampoContrasena.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import CamposContrasenaNueva from '../components/CamposContrasenaNueva.jsx'
import { FilaNotificaciones } from '../components/Notificaciones.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import Avatar from '../avatar/Avatar.jsx'
import { DISTINTAS } from '../contrasena.js'
import { useEnvio } from '../viajes/useEnvio.js'

// Formulario que se abre en el sitio de su fila, con Cancelar y Guardar.
function Editar({ titulo, envio, onCerrar, children }) {
  const { enviando, enviar, error } = envio
  return (
    <form className="tarjeta" onSubmit={enviar} aria-label={titulo}>
      <h2>{titulo}</h2>
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

function CambiarNombre({ onCerrar, onHecho }) {
  const { usuaria, guardarNombre } = useAuth()
  const [nombre, setNombre] = useState(usuaria.nombre)
  const envio = useEnvio(async () => {
    await guardarNombre(nombre)
    onHecho('Nombre cambiado.')
  })
  return (
    <Editar titulo="Cambiar mi nombre" envio={envio} onCerrar={onCerrar}>
      <CampoFormulario
        id="nombre"
        etiqueta="Nombre"
        valor={nombre}
        onChange={setNombre}
        autoComplete="given-name"
        maxLength={60}
        error={envio.campos.nombre}
        autoFocus
      />
    </Editar>
  )
}

function CambiarContrasena({ onCerrar, onHecho }) {
  const { cambiarContrasena } = useAuth()
  const [actual, setActual] = useState('')
  const [password, setPassword] = useState('')
  const [repetida, setRepetida] = useState('')
  const envio = useEnvio(async () => {
    if (password !== repetida) throw new Error(DISTINTAS)
    await cambiarContrasena(actual, password)
    onHecho('Contraseña cambiada. En tus otros dispositivos tendrás que volver a entrar.')
  })
  const arreglado = envio.error === DISTINTAS && password === repetida
  return (
    <Editar titulo="Cambiar mi contraseña" envio={arreglado ? { ...envio, error: '' } : envio} onCerrar={onCerrar}>
      <CampoContrasena
        id="actual"
        etiqueta="La de ahora"
        valor={actual}
        onChange={setActual}
        error={envio.campos.actual}
        autoFocus
      />
      <CamposContrasenaNueva
        etiqueta="La nueva"
        password={password}
        onPassword={setPassword}
        repetida={repetida}
        onRepetida={setRepetida}
        error={envio.campos.password}
      />
    </Editar>
  )
}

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
  const [editando, setEditando] = useState(null) // 'nombre' o 'contrasena'
  const [hecho, setHecho] = useState('')
  const editar = (que) => {
    setHecho('')
    setEditando(que)
  }
  const alEditar = {
    onCerrar: () => setEditando(null),
    onHecho: (mensaje) => {
      setEditando(null)
      setHecho(mensaje)
    },
  }
  return (
    <section className="cuenta">
      <header className="portada">
        <Paisaje />
        {usuaria.avatar && <Avatar avatar={usuaria.avatar} vista="cuerpo" parpadea />}
      </header>
      <h1>{usuaria.nombre}</h1>
      <p className="suave">{usuaria.email}</p>
      <p role="status" className="cuenta-hecho">
        {hecho}
      </p>
      <nav className="filas" aria-label="Mi cuenta">
        <Link className="fila" to="/personaje" state={desde}>
          <Icono nombre="persona" />
          {usuaria.avatar ? 'Cambiar mi personaje' : 'Crear mi personaje'}
        </Link>
      </nav>
      {editando === 'nombre' ? (
        <CambiarNombre {...alEditar} />
      ) : (
        <button type="button" className="fila" onClick={() => editar('nombre')}>
          <Icono nombre="lapiz" />
          Cambiar mi nombre
        </button>
      )}
      {editando === 'contrasena' ? (
        <CambiarContrasena {...alEditar} />
      ) : (
        <button type="button" className="fila" onClick={() => editar('contrasena')}>
          <Icono nombre="llave" />
          Cambiar mi contraseña
        </button>
      )}
      <FilaNotificaciones />
      <nav className="filas" aria-label="Información">
        <Link className="fila" to="/privacidad" state={desde}>
          <Icono nombre="escudo" />
          Privacidad
        </Link>
        <Link className="fila" to="/aviso-legal" state={desde}>
          <Icono nombre="documento" />
          Aviso legal
        </Link>
      </nav>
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
          recordarEmail(null)
        }}
      />
    </RutaProtegida>
  )
}

export default CuentaPage
