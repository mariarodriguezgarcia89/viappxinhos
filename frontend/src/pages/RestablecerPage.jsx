import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import AccesoLayout from '../components/AccesoLayout.jsx'
import CamposContrasenaNueva from '../components/CamposContrasenaNueva.jsx'
import { DISTINTAS } from '../contrasena.js'
import { useEnvio } from '../viajes/useEnvio.js'

// A donde lleva el enlace del correo: /restablecer#código
function RestablecerPage() {
  const { restablecer } = useAuth()
  const navigate = useNavigate()
  const { hash } = useLocation()
  // Si se abre otro enlace sin cerrar la página, vale el último
  const [codigo, setCodigo] = useState(hash.slice(1))
  if (hash && hash.slice(1) !== codigo) setCodigo(hash.slice(1))
  const [password, setPassword] = useState('')
  const [repetida, setRepetida] = useState('')
  const [noVale, setNoVale] = useState(!hash)
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    if (password !== repetida) throw new Error(DISTINTAS)
    try {
      await restablecer(codigo, password)
    } catch (err) {
      if (err.status !== 410 && !err.detalles?.some((d) => d.campo === 'codigo')) throw err
      return setNoVale(true)
    }
    navigate('/', { replace: true })
  })

  // El código no se queda en la barra de direcciones ni en el historial
  useEffect(() => {
    if (hash) navigate('/restablecer', { replace: true })
  }, [hash, navigate])

  return (
    <AccesoLayout
      titulo={noVale ? 'Este enlace ya no vale' : 'Pon otra contraseña'}
      tipo="login"
      cambio={{ pregunta: '¿Ya te has acordado?', texto: 'Inicia sesión', ruta: '/login' }}
    >
      {noVale ? (
        <div className="correo-enviado">
          <p role="alert">Ha caducado, ya se ha usado o está incompleto.</p>
          <Link className="boton" to="/recuperar">
            Pedir otro enlace
          </Link>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <CamposContrasenaNueva
            password={password}
            onPassword={setPassword}
            repetida={repetida}
            onRepetida={setRepetida}
            error={campos.password}
          />
          {error && !(error === DISTINTAS && password === repetida) && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar y entrar'}
          </button>
        </form>
      )}
    </AccesoLayout>
  )
}

export default RestablecerPage
