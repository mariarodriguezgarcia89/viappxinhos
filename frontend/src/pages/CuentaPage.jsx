import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import RutaProtegida from '../auth/RutaProtegida.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EnlacesLegales from '../components/EnlacesLegales.jsx'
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
      <button type="button" className="secundario" onClick={() => setAbierto(true)}>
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
      <CampoFormulario
        id="borrar-password"
        etiqueta="Escribe tu contraseña para confirmarlo"
        tipo="password"
        valor={password}
        onChange={setPassword}
        autoComplete="current-password"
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
  const { usuaria } = useAuth()
  return (
    <section className="cuenta">
      <p>
        <Link to="/">← Mis viajes</Link>
      </p>
      <h1>Mi cuenta</h1>
      <p>{usuaria.nombre}</p>
      <p>{usuaria.email}</p>
      <EnlacesLegales />
      <h2>Borrar la cuenta</h2>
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
    <RutaProtegida>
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
