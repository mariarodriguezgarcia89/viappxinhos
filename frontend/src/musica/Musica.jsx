import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { useEnvio } from '../viajes/useEnvio.js'
import { leerEnlace, nombreDeLista } from './spotify.js'

function Formulario({ actual, onGuardar, onCerrar }) {
  const [enlace, setEnlace] = useState(actual?.url ?? '')
  const { enviando, error, enviar } = useEnvio(async () => {
    const url = leerEnlace(enlace)
    await onGuardar({ url, titulo: await nombreDeLista(url) })
  })
  return (
    <form onSubmit={enviar}>
      <CampoFormulario
        id="musica-enlace"
        etiqueta="Enlace de la lista"
        valor={enlace}
        onChange={setEnlace}
        error={error}
        placeholder="https://open.spotify.com/playlist/…"
        maxLength={1000}
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        autoFocus
      />
      <p className="suave">En Spotify, abre la lista y pulsa «Compartir» y «Copiar enlace».</p>
      <div className="botones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  )
}

// La lista de Spotify del viaje. Se abre en Spotify: aquí solo está el enlace.
function Musica({ viaje, onCambio }) {
  const { pedir } = useAuth()
  const [editando, setEditando] = useState(false)
  const { musica } = viaje

  async function guardar(nueva) {
    await pedir(`/viajes/${viaje.id}/musica`, { method: 'PUT', body: { musica: nueva } })
    setEditando(false)
    onCambio()
  }
  const quitar = useEnvio(() => guardar(null))

  return (
    <section className="musica" aria-label="Música del viaje">
      <div className="musica-cinta">
        <Icono nombre="cinta" tam={48} />
        <span>
          <strong>{musica ? (musica.titulo ?? 'La lista del viaje') : 'La música del viaje'}</strong>
          <small>{musica ? 'Lista de Spotify' : 'Una lista de Spotify para todo el grupo'}</small>
        </span>
      </div>
      {editando ? (
        <Formulario actual={musica} onGuardar={guardar} onCerrar={() => setEditando(false)} />
      ) : musica ? (
        <div className="acciones">
          <a className="boton" href={musica.url} target="_blank" rel="noopener noreferrer">
            <Icono nombre="abrir" />
            Escuchar
          </a>
          <button type="button" className="secundario solo-icono" aria-label="Cambiar la lista" onClick={() => setEditando(true)}>
            <Icono nombre="lapiz" />
          </button>
          <BotonConfirmar
            icono="papelera"
            pregunta="¿Quitar la lista del viaje? En Spotify sigue igual."
            confirmar="Sí, quitar"
            disabled={quitar.enviando}
            onConfirmar={quitar.enviar}
          >
            Quitar la lista
          </BotonConfirmar>
        </div>
      ) : (
        <button type="button" className="secundario" onClick={() => setEditando(true)}>
          <Icono nombre="mas" />
          Poner la lista
        </button>
      )}
      {quitar.error && (
        <p role="alert" className="error">
          {quitar.error}
        </p>
      )}
    </section>
  )
}

export default Musica
