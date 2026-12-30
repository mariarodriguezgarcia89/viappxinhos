import { useState } from 'react'
import { useLocation } from 'react-router'
import { apiFetch } from '../api.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { useEnvio } from '../viajes/useEnvio.js'

// Contraseña olvidada: pide el email y manda un enlace.
function RecuperarPage() {
  const { state } = useLocation()
  const [email, setEmail] = useState(state?.email ?? '')
  const [enviado, setEnviado] = useState(false)
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    await apiFetch('/auth/recuperar', { method: 'POST', body: { email } })
    setEnviado(true)
  })

  return (
    <AccesoLayout
      titulo={enviado ? 'Mira tu correo' : '¿No te acuerdas?'}
      tipo="login"
      cambio={{ pregunta: '¿Ya la tienes?', texto: 'Inicia sesión', ruta: '/login', state: { desde: state?.desde } }}
    >
      {enviado ? (
        <div className="correo-enviado">
          <span className="loseta-icono">
            <Icono nombre="sobre" />
          </span>
          <p role="status">
            Si <strong>{email.trim()}</strong> tiene cuenta, le acaba de salir un enlace para poner otra contraseña.
          </p>
          <p className="suave">Vale durante una hora. Si no aparece, mira en la carpeta de spam.</p>
          <button type="button" className="secundario" onClick={() => setEnviado(false)}>
            No me ha llegado
          </button>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <p className="suave">Te mandamos un enlace para poner otra contraseña.</p>
          <CampoFormulario
            id="email"
            etiqueta="Email"
            tipo="email"
            valor={email}
            onChange={setEmail}
            autoComplete="email"
            error={campos.email}
          />
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Mandarme el enlace'}
          </button>
        </form>
      )}
    </AccesoLayout>
  )
}

export default RecuperarPage
