import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Retrato from '../avatar/Retrato.jsx'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import Diploma from '../premios/Diploma.jsx'
import { PREMIOS } from '../premios/premios.js'
import { diaCorto, fechaDeHoy } from '../viajes/fechas.js'
import { useDatos } from '../viajes/useDatos.js'
import { useEnvio } from '../viajes/useEnvio.js'

const lista = new Intl.ListFormat('es')

// Antes del último día solo se enseña lo que habrá en juego.
function Vitrina({ viaje }) {
  return (
    <>
      <p className="premios-intro">
        Se votan el último día, el {diaCorto(viaje.fecha_fin)}. Hasta entonces, a hacer méritos.
      </p>
      <ul className="vitrina">
        {PREMIOS.map(({ id, nombre, motivo, icono, color }) => (
          <li key={id} style={{ '--color-premio': color }}>
            <Icono nombre={icono} tam={48} />
            <strong>{nombre}</strong>
            <small>{motivo}</small>
          </li>
        ))}
      </ul>
    </>
  )
}

// Un premio cada vez; al tocar a alguien se pasa al siguiente.
function Papeleta({ viaje, votos, onVotar, onAcabar, desde }) {
  const [paso, setPaso] = useState(desde)
  const [fallo, setFallo] = useState('')
  const { id, nombre, motivo, icono, color } = PREMIOS[paso]
  const seguir = () => (paso === PREMIOS.length - 1 ? onAcabar() : setPaso(paso + 1))

  async function votar(persona) {
    setFallo('')
    try {
      await onVotar(id, persona)
      seguir()
    } catch (err) {
      setFallo(err.message)
    }
  }
  return (
    <section className="papeleta" style={{ '--color-premio': color }} aria-labelledby="premio">
      <header>
        <p>
          {paso + 1} de {PREMIOS.length}
        </p>
        <Icono nombre={icono} tam={72} />
        <h2 id="premio">{nombre}</h2>
        <p>{motivo}</p>
      </header>
      <div className="candidatos">
        {viaje.participantes.map((persona) => (
          <button
            key={persona.id}
            type="button"
            className="secundario"
            aria-pressed={votos[id] === persona.id}
            onClick={() => votar(persona.id)}
          >
            <Retrato persona={persona} />
            {persona.nombre}
          </button>
        ))}
      </div>
      {fallo && (
        <p role="alert" className="error">
          {fallo}
        </p>
      )}
      <div className="acciones">
        <button type="button" className="secundario" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>
          Anterior
        </button>
        <button type="button" className="secundario" onClick={seguir}>
          {votos[id] ? 'Siguiente' : 'Saltar'}
        </button>
      </div>
    </section>
  )
}

function Espera({ viaje, premios, onSeguir, onAbrir }) {
  const { enviando, error, enviar } = useEnvio(onAbrir)
  const { usuaria } = useAuth()
  const faltan = viaje.participantes.filter(({ id }) => !premios.han_votado.includes(id))
  const yoHeAcabado = premios.han_votado.includes(usuaria.id)
  const hayVotos = premios.han_votado.length > 0 || Object.keys(premios.votos).length > 0
  return (
    <section className="premios-espera">
      <Icono nombre="sobre" tam={96} />
      <h2>{faltan.length === 0 ? 'Ya están todos los votos' : 'Los sobres están cerrados'}</h2>
      <p>
        {faltan.length === 0
          ? 'Avisa al grupo antes de abrirlos: esto se ve mejor en compañía.'
          : `Por votar: ${lista.format(faltan.map(({ nombre }) => nombre))}.`}
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {faltan.length === 0 && (
        <button type="button" disabled={enviando} onClick={enviar}>
          <Icono nombre="trofeo" />
          Abrir los sobres
        </button>
      )}
      <button type="button" className="secundario" disabled={enviando} onClick={onSeguir}>
        {yoHeAcabado ? 'Cambiar mis votos' : 'Seguir votando'}
      </button>
      {faltan.length > 0 && hayVotos && viaje.rol === 'creadora' && (
        <BotonConfirmar
          pregunta="Falta gente por votar. Si los abres, ya no podrá hacerlo nadie."
          confirmar="Abrir ya"
          claseConfirmar=""
          disabled={enviando}
          onConfirmar={enviar}
        >
          Abrirlos sin esperar
        </BotonConfirmar>
      )}
    </section>
  )
}

function Sobres({ viaje, resultados }) {
  const [vistos, setVistos] = useState([])
  const [abierto, setAbierto] = useState(null)
  const premiados = useMemo(
    () =>
      PREMIOS.map((premio) => {
        const { ganan = [], votos = 0 } = resultados[premio.id] ?? {}
        return { premio, votos, ganan: viaje.participantes.filter(({ id }) => ganan.includes(id)) }
      }),
    [resultados, viaje],
  )
  const cual = premiados.find(({ premio }) => premio.id === abierto)
  return (
    <>
      <p className="premios-intro">Toca cada sobre para abrirlo.</p>
      <ul className="vitrina">
        {premiados.map(({ premio, ganan }) => {
          const desierto = ganan.length === 0
          const visto = vistos.includes(premio.id)
          return (
            <li key={premio.id} style={{ '--color-premio': premio.color }}>
              <button
                type="button"
                disabled={desierto}
                onClick={() => {
                  setVistos([...vistos, premio.id])
                  setAbierto(premio.id)
                }}
              >
                {visto ? <Retrato persona={ganan[0]} vista="cara" alto={50} /> : <Icono nombre="sobre" tam={48} />}
                <strong>{premio.nombre}</strong>
                <small>
                  {desierto ? 'Desierto' : visto ? lista.format(ganan.map(({ nombre }) => nombre)) : 'Y gana…'}
                </small>
              </button>
            </li>
          )
        })}
      </ul>
      {cual && <Diploma {...cual} viaje={viaje} onCerrar={() => setAbierto(null)} />}
    </>
  )
}

function Premios({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/premios`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const [votando, setVotando] = useState(null) // null: según lo que falte por votar

  if (viaje.participantes.length < 2) return <Vacio icono="trofeo">Para dar premios hace falta alguien más en el viaje.</Vacio>
  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { premios } = datos
  if (premios.abiertos) return <Sobres viaje={viaje} resultados={premios.resultados} />
  if (!premios.se_vota || fechaDeHoy() < viaje.fecha_fin) return <Vitrina viaje={viaje} />

  const primero = PREMIOS.findIndex(({ id }) => !premios.votos[id])
  if (votando ?? primero !== -1) {
    return (
      <Papeleta
        viaje={viaje}
        votos={premios.votos}
        desde={Math.max(primero, 0)}
        onAcabar={() => {
          setVotando(false)
          recargar()
        }}
        onVotar={async (premio, votada) => {
          setVotando(true)
          await pedir(`${ruta}/${premio}/voto`, { method: 'PUT', body: { votada } })
          cambiar((antes) => ({ premios: { ...antes.premios, votos: { ...antes.premios.votos, [premio]: votada } } }))
        }}
      />
    )
  }
  return (
    <Espera
      viaje={viaje}
      premios={premios}
      onSeguir={() => setVotando(true)}
      onAbrir={async () => {
        const nuevos = await pedir(`${ruta}/abrir`, { method: 'POST' })
        cambiar(() => nuevos)
      }}
    />
  )
}

function PremiosPage() {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  return (
    <section>
      <Cabecera titulo="Premios del viaje" volver={`/viajes/${viajeId}/grupo`} a="Volver al grupo" />
      {datos ? <Premios viaje={datos.viaje} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default PremiosPage
