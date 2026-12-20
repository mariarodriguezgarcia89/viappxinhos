import { useState } from 'react'
import CampoFormulario from './CampoFormulario.jsx'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    // De momento solo lo mostramos en consola; en la semana 2 irá al backend.
    // La contraseña no se muestra nunca, ni siquiera en consola.
    console.log('Intento de login con:', email)
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Iniciar sesión</h2>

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

      <button type="submit">Entrar</button>
    </form>
  )
}

export default LoginForm
