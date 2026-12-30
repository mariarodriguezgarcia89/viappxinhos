import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Icono from '../components/Icono.jsx'
import { useEnvio } from './useEnvio.js'

// Solo para quien organiza. Si hay más gente, hay que marcar que se sabe que también lo pierden.
function BorrarViaje({ viaje }) {
  const { pedir } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [seguro, setSeguro] = useState(false)
  const resto = viaje.participantes.length - 1
  const { enviando, error, enviar } = useEnvio(async () => {
    await pedir(`/viajes/${viaje.id}`, { method: 'DELETE' })
    navigate('/', { replace: true, state: { hecho: `Has borrado «${viaje.nombre}».` } })
  })

  if (!abierto) {
    return (
      <button type="button" className="fila fila-peligro" onClick={() => setAbierto(true)}>
        <Icono nombre="papelera" />
        Borrar el viaje
      </button>
    )
  }
  return (
    <form className="tarjeta borrar-viaje" onSubmit={enviar} aria-label="Borrar el viaje">
      <h3>¿Borrar «{viaje.nombre}»?</h3>
      <p>
        Se borra todo: planes, reservas, billetes, documentos, fotos y cuentas. <strong>No se puede deshacer.</strong>
      </p>
      {resto > 0 && (
        <label className="casilla">
          <input type="checkbox" checked={seguro} onChange={(event) => setSeguro(event.target.checked)} />
          <span>{resto === 1 ? 'También lo pierde la otra persona del viaje' : `También lo pierden las otras ${resto} personas`}</span>
        </label>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button
          type="button"
          className="secundario"
          autoFocus
          onClick={() => {
            setSeguro(false)
            setAbierto(false)
          }}
        >
          Cancelar
        </button>
        <button type="submit" className="peligro" disabled={enviando || (resto > 0 && !seguro)}>
          {enviando ? 'Borrando…' : 'Borrar para siempre'}
        </button>
      </div>
    </form>
  )
}

export default BorrarViaje
