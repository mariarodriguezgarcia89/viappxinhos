import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'

function LoginPage() {
  const { usuaria, iniciarSesion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const destino = location.state?.desde ?? '/'
  if (usuaria) return <Navigate to={destino} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await iniciarSesion(email, password)
      navigate(destino, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AccesoLayout titulo="Inicia sesión">
      <form onSubmit={handleSubmit}>
        <CampoFormulario
          id="email"
          etiqueta="Email"
          tipo="email"
          valor={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <CampoFormulario
          id="password"
          etiqueta="Contraseña"
          tipo="password"
          valor={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p>
        ¿No tienes cuenta? <Link to="/registro" state={location.state}>Regístrate</Link>
      </p>
    </AccesoLayout>
  )
}

export default LoginPage
