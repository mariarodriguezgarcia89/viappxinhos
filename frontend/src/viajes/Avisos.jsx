import { useState } from 'react'
import { Link } from 'react-router'
import Icono from '../components/Icono.jsx'
import { APARTADOS } from './apartados.js'
import { apartadoAviso, textoAviso } from './avisos.js'
import { haceCuanto } from './fechas.js'
import { useAvisos } from './useAvisos.js'

const DE_ENTRADA = 2

// Panel de inicio con lo que ha hecho el resto y aún no se ha visto. Al tocar una se abre su
// apartado del viaje, y es esa pantalla la que la marca como vista (ViajePage).
function Avisos() {
  const { avisos, error, recargar, marcarVistos } = useAvisos()
  const [todos, setTodos] = useState(false)
  const [fallo, setFallo] = useState('')

  async function marcarTodos() {
    setFallo('')
    try {
      await marcarVistos(avisos)
    } catch (err) {
      setFallo(err.message)
    }
    recargar() // si había más de las que caben, o si ha fallado
  }

  return (
    <section className="tarjeta avisos" aria-labelledby="avisos-titulo">
      <header>
        <Icono nombre="campana" />
        <h2 id="avisos-titulo">Notificaciones</h2>
        {avisos?.length > 0 && (
          <span className="etiqueta">
            {avisos.length}
            <span className="solo-lector"> sin ver</span>
          </span>
        )}
      </header>
      {!avisos && <p className="suave">{error ? 'Ahora mismo no se pueden cargar.' : 'Cargando…'}</p>}
      {avisos?.length === 0 && <p className="suave">Estás al día. Aquí verás lo que haga el resto en vuestros viajes.</p>}
      {avisos?.length > 0 && (
        <ul>
          {(todos ? avisos : avisos.slice(0, DE_ENTRADA)).map((aviso) => (
            <li key={aviso.id}>
              <Link to={`/viajes/${aviso.viaje_id}/${apartadoAviso(aviso)}`}>
                <span className="loseta-icono">
                  <Icono nombre={APARTADOS[apartadoAviso(aviso)].icono} />
                </span>
                <span>
                  <strong>{aviso.autora}</strong> {textoAviso(aviso)}
                  <small>
                    {aviso.viaje} · {haceCuanto(aviso.created_at)}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {fallo && (
        <p role="alert" className="error">
          {fallo}
        </p>
      )}
      {avisos?.length > 0 && (
        <div className="botones">
          {avisos.length > DE_ENTRADA && (
            <button type="button" className="secundario" aria-expanded={todos} onClick={() => setTodos(!todos)}>
              {todos ? 'Ver menos' : `Ver las ${avisos.length}`}
            </button>
          )}
          <button type="button" className="secundario" onClick={marcarTodos}>
            Marcar todas como vistas
          </button>
        </div>
      )}
    </section>
  )
}

export default Avisos
