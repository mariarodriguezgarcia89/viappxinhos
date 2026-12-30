import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import CamposContrasenaNueva from '../components/CamposContrasenaNueva.jsx'
import { DISTINTAS } from '../contrasena.js'

function RegistroPage() {
  const { usuaria, registrarse } = useAuth()
  const navigate = useNavigate()
  // Si venía de un enlace de invitación, se recuerda hasta el final.
  const { state } = useLocation()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repetida, setRepetida] = useState('')
  // Consentimiento RGPD: nunca premarcado.
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false)
  const [error, setError] = useState('')
  const [erroresCampo, setErroresCampo] = useState({})
  const [enviando, setEnviando] = useState(false)

  // La cuenta recién creada empieza por su personaje, aunque ya lo tenga hecho.
  const destino = usuaria?.avatar && !enviando ? (state?.desde ?? '/') : '/personaje'
  const recien = { ...state, recien: true }
  if (usuaria) return <Navigate to={destino} replace state={enviando ? recien : state} />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setErroresCampo({})
    if (password !== repetida) {
      setError(DISTINTAS)
      document.getElementById('password-repetida').focus()
      return
    }
    setEnviando(true)
    try {
      await registrarse({ nombre, email, password, aceptaPrivacidad })
      navigate('/personaje', { replace: true, state: recien })
    } catch (err) {
      setError(err.message)
      setErroresCampo(Object.fromEntries((err.detalles ?? []).map((d) => [d.campo, d.mensaje])))
      setEnviando(false) // si va bien se queda: esta pantalla se pinta otra vez antes de irse a /personaje
    }
  }

  return (
    <AccesoLayout
      titulo="Crea tu cuenta"
      tipo="registro"
      cambio={{ pregunta: '¿Ya tienes cuenta?', texto: 'Inicia sesión', ruta: '/login', state }}
    >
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
        <CamposContrasenaNueva
          password={password}
          onPassword={setPassword}
          repetida={repetida}
          onRepetida={setRepetida}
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
            Acepto la{' '}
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
    </AccesoLayout>
  )
}

export default RegistroPage
