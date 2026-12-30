import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import Retrato from '../avatar/Retrato.jsx'
import { A_ELEGIR, CAMBIOS } from '../avatar/cambios.js'
import Icono from '../components/Icono.jsx'
import { comoVaElDia } from '../tiempo/tiempo.js'
import { useTiempo } from '../tiempo/useTiempo.js'
import { fechaDeHoy } from './fechas.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

const SIN_NADA = []

// Ventana para decir cómo va una misma hoy: cada opción se ve ya puesta en su personaje.
function ComoVas({ persona, delDia, onPoner, onCerrar }) {
  const dialogo = useRef(null)
  const elegido = useRef(null)
  const { enviando, error, enviar } = useEnvio(() => onPoner(elegido.current))
  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])
  return (
    <dialog ref={dialogo} className="como-vas" aria-labelledby="como-vas-titulo" onClose={onCerrar}>
      <header>
        <h2 id="como-vas-titulo">¿Cómo vas hoy?</h2>
        <button type="button" className="secundario solo-icono" aria-label="Cerrar" onClick={() => dialogo.current.close()}>
          <Icono nombre="cerrar" />
        </button>
      </header>
      <div className="como-vas-opciones">
        {A_ELEGIR.map((id) => (
          <button
            key={id}
            type="button"
            className="secundario"
            aria-pressed={id === persona.estado}
            disabled={enviando}
            onClick={() => {
              elegido.current = id === persona.estado ? null : id
              enviar()
            }}
          >
            <Avatar avatar={persona.avatar} cambios={[...delDia, id]} />
            {CAMBIOS[id].nombre}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <p className="suave">{persona.estado ? 'Toca otra vez el que llevas para quitártelo.' : 'Se te pasa en un día.'}</p>
    </dialog>
  )
}

function Participantes({ viaje, onCambio }) {
  const { pedir, usuaria } = useAuth()
  // Si fallan, los personajes salen como siempre
  const actividades = useDatos(`/viajes/${viaje.id}/actividades`).datos?.actividades ?? SIN_NADA
  const transportes = useDatos(`/viajes/${viaje.id}/transportes`).datos?.transportes ?? SIN_NADA
  const { tiempoDe } = useTiempo(viaje, transportes)
  const [eligiendo, setEligiendo] = useState(false)

  const va = comoVaElDia(viaje, { actividades, transportes, tiempo: tiempoDe(fechaDeHoy()) })
  const delDia = va.map(({ cambio }) => cambio)
  // Lo que se pone cada cual va encima de lo que pone el viaje
  const cambiosDe = ({ estado }) => (estado ? [...delDia.filter((id) => id !== estado), estado] : delDia)
  const yo = viaje.participantes.find(({ id }) => id === usuaria.id)

  async function poner(estado) {
    await pedir(`/viajes/${viaje.id}/estado`, { method: 'PUT', body: { estado } })
    setEligiendo(false)
    onCambio()
  }

  return (
    <>
      {va.length > 0 && <p className="hoy-toca">{va.map(({ motivo }) => motivo).join('. ')}.</p>}
      <ul className="participantes">
        {viaje.participantes.map((persona) => (
          <li key={persona.id}>
            <Retrato persona={persona} cambios={cambiosDe(persona)} />
            {persona.nombre}
            {persona.estado && <span className="etiqueta">{CAMBIOS[persona.estado]?.nombre}</span>}
            {persona.rol === 'creadora' && <span className="etiqueta">Organiza</span>}
          </li>
        ))}
      </ul>
      <div className="botones">
        {yo?.avatar && (
          <button type="button" className="secundario" onClick={() => setEligiendo(true)}>
            ¿Cómo vas hoy?
          </button>
        )}
        {viaje.codigo_invitacion && (
          <Link className="boton secundario" to={`/viajes/${viaje.id}/invitar`}>
            <Icono nombre="mas" />
            Invitar
          </Link>
        )}
      </div>
      {eligiendo && <ComoVas persona={yo} delDia={delDia} onPoner={poner} onCerrar={() => setEligiendo(false)} />}
    </>
  )
}

export default Participantes
