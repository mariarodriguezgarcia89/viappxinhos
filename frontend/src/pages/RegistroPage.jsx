import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'

function RegistroPage() {
  const { usuaria, registrarse } = useAuth()
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Consentimiento RGPD: nunca premarcado.
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false)
  const [error, setError] = useState('')
  const [erroresCampo, setErroresCampo] = useState({})
  const [enviando, setEnviando] = useState(false)

  // La cuenta recién creada empieza por su personaje.
  const destino = usuaria?.avatar ? '/' : '/personaje'
  if (usuaria) return <Navigate to={destino} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setErroresCampo({})
    setEnviando(true)
    try {
      await registrarse({ nombre, email, password, aceptaPrivacidad })
      navigate('/personaje', { replace: true })
    } catch (err) {
      setError(err.message)
      setErroresCampo(Object.fromEntries((err.detalles ?? []).map((d) => [d.campo, d.mensaje])))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AccesoLayout titulo="Crea tu cuenta">
      <form onSubmit={handleSubmit}>
        <CampoFormulario
          id="nombre"
          etiqueta="Nombre"
          valor={nombre}
          onChange={setNombre}
          autoComplete="given-name"
          maxLength={60}
          error={erroresCampo.nombre}
        />
        <CampoFormulario
          id="email"
          etiqueta="Email"
          tipo="email"
          valor={email}
          onChange={setEmail}
          autoComplete="email"
          error={erroresCampo.email}
        />
        <CampoFormulario
          id="password"
          etiqueta="Contraseña (mínimo 8 caracteres)"
          tipo="password"
          valor={password}
          onChange={setPassword}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          error={erroresCampo.password}
        />
        <div className="campo-check">
          <input
            id="aceptaPrivacidad"
            type="checkbox"
            checked={aceptaPrivacidad}
            onChange={(event) => setAceptaPrivacidad(event.target.checked)}
            required
          />
          <label htmlFor="aceptaPrivacidad">
            He leído y acepto la{' '}
            <Link to="/privacidad" target="_blank">
              política de privacidad
            </Link>
          </label>
        </div>
        {error && (
          <p role="alert" className="error">
            {erroresCampo.aceptaPrivacidad ?? error}
          </p>
        )}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
      <p>
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </AccesoLayout>
  )
}

export default RegistroPage
