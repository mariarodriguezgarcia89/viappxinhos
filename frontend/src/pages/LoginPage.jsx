import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import { leerEmail } from '../auth/sesion.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CampoContrasena from '../components/CampoContrasena.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'

function LoginPage() {
  const { usuaria, iniciarSesion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(leerEmail)
  const [password, setPassword] = useState('')
  const [recordar, setRecordar] = useState(true)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const destino = location.state?.desde ?? '/'
  if (usuaria) return <Navigate to={destino} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await iniciarSesion(email, password, recordar)
      navigate(destino, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AccesoLayout
      titulo="Inicia sesión"
      tipo="login"
      cambio={{ pregunta: '¿No tienes cuenta?', texto: 'Regístrate', ruta: '/registro', state: location.state }}
    >
      <form onSubmit={handleSubmit}>
        <CampoFormulario
          id="email"
          etiqueta="Email"
          tipo="email"
          valor={email}
          onChange={setEmail}
          autoComplete="username"
        />
        <CampoContrasena id="password" etiqueta="Contraseña" valor={password} onChange={setPassword} />
        <Link className="olvidada" to="/recuperar" state={{ ...location.state, email }}>
          ¿Has olvidado la contraseña?
        </Link>
        <div className="campo-check">
          <input
            id="recordar"
            type="checkbox"
            checked={recordar}
            onChange={(event) => setRecordar(event.target.checked)}
          />
          <label htmlFor="recordar">Recordarme en este dispositivo</label>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </AccesoLayout>
  )
}

export default LoginPage
