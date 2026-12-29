import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { activarNotificaciones, desactivarNotificaciones, estadoNotificaciones } from '../notificaciones.js'
import Icono from './Icono.jsx'

const CLAVE_LUEGO = 'viappxinhos.notificaciones-luego'

function useNotificaciones() {
  const { pedir } = useAuth()
  const [estado, setEstado] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelado = false
    const mirar = () =>
      estadoNotificaciones()
        .catch(() => 'no')
        .then((nuevo) => !cancelado && setEstado(nuevo))
    mirar()
    // Por si se ha cambiado el permiso en los ajustes del móvil
    document.addEventListener('visibilitychange', mirar)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', mirar)
    }
  }, [])

  const hacer = (accion) => async () => {
    setError('')
    setOcupado(true)
    try {
      await accion(pedir)
    } catch (err) {
      setError(err.message)
    }
    setEstado(await estadoNotificaciones().catch(() => 'no'))
    setOcupado(false)
  }
  return { estado, ocupado, error, activar: hacer(activarNotificaciones), desactivar: hacer(desactivarNotificaciones) }
}

const Fallo = ({ children }) =>
  children && (
    <p role="alert" className="error">
      {children}
    </p>
  )

const PasosIphone = () => (
  <ol className="pasos">
    <li>
      Toca <strong>Compartir</strong> <Icono nombre="compartir" /> en el navegador
    </li>
    <li>
      Elige <strong>Añadir a pantalla de inicio</strong>
    </li>
    <li>Abre viAppxiños desde ese icono y actívalas</li>
  </ol>
)

// En el inicio, hasta que se activan o se dice que ahora no.
export function OfrecerNotificaciones() {
  const { estado, ocupado, error, activar } = useNotificaciones()
  const [luego, setLuego] = useState(() => Boolean(localStorage.getItem(CLAVE_LUEGO)))
  if (luego || !['apagadas', 'instalar'].includes(estado)) return null

  return (
    <section className="tarjeta ofrecer" aria-labelledby="ofrecer-titulo">
      <span className="loseta-icono">
        <Icono nombre="campana" />
      </span>
      <div>
        <h2 id="ofrecer-titulo">Que no se te pase nada</h2>
        <p>Te avisamos en el móvil aunque tengas la app cerrada.</p>
      </div>
      {estado === 'instalar' && <PasosIphone />}
      <Fallo>{error}</Fallo>
      <div className="botones">
        <button
          type="button"
          className="secundario"
          onClick={() => {
            localStorage.setItem(CLAVE_LUEGO, 'si')
            setLuego(true)
          }}
        >
          Ahora no
        </button>
        {estado === 'apagadas' && (
          <button type="button" disabled={ocupado} onClick={activar}>
            {ocupado ? 'Activando…' : 'Activar'}
          </button>
        )}
      </div>
    </section>
  )
}

// En el perfil, siempre a mano.
export function FilaNotificaciones() {
  const { estado, ocupado, error, activar, desactivar } = useNotificaciones()
  if (!estado) return null
  const activas = estado === 'activas'

  if (estado === 'activas' || estado === 'apagadas') {
    return (
      <>
        <button
          type="button"
          role="switch"
          aria-checked={activas}
          className="fila"
          disabled={ocupado}
          onClick={activas ? desactivar : activar}
        >
          <Icono nombre="campana" />
          Notificaciones en este dispositivo
          <span className="interruptor" aria-hidden="true" />
        </button>
        <Fallo>{error}</Fallo>
      </>
    )
  }
  return (
    <div className="fila fila-nota">
      <Icono nombre="campana" />
      <div>
        Notificaciones
        {estado === 'instalar' && <PasosIphone />}
        {estado === 'bloqueadas' && (
          <small>Están bloqueadas. Permítelas para esta web en los ajustes del navegador.</small>
        )}
        {estado === 'no' && <small>Este navegador no las admite.</small>}
      </div>
    </div>
  )
}
