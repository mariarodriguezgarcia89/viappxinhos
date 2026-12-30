import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Retrato from '../avatar/Retrato.jsx'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import Rueda from '../ruleta/Rueda.jsx'
import { DURACION, EN_JUEGO, LARGO_MAXIMO, giroHasta } from '../ruleta/rueda.js'
import { haceCuanto } from '../viajes/fechas.js'
import { quienEs } from '../viajes/personas.js'
import { useDatos } from '../viajes/useDatos.js'
import { useEnvio } from '../viajes/useEnvio.js'

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms))
const CARA_QUE_SE_LE_QUEDA = ['mosqueo']

function Resultado({ persona, texto, onCerrar }) {
  const dialogo = useRef(null)
  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])
  return (
    <dialog ref={dialogo} className="ha-salido" aria-labelledby="ha-salido" onClose={onCerrar}>
      <h2 id="ha-salido">
        <small>A {persona.nombre} le toca</small> {texto}
      </h2>
      <Retrato persona={persona} alto={224} cambios={CARA_QUE_SE_LE_QUEDA} />
      <button type="button" onClick={() => dialogo.current.close()}>
        Qué remedio
      </button>
    </dialog>
  )
}

function Ruleta({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/ruleta`
  const { datos, recargar } = useDatos(ruta)
  const [elegido, setElegido] = useState(EN_JUEGO[0]) // null: lo escrito a mano
  const [mio, setMio] = useState('')
  const [fuera, setFuera] = useState([])
  const [giro, setGiro] = useState(0)
  const [salido, setSalido] = useState(null)
  const sigue = useRef(false)
  useEffect(() => {
    sigue.current = true
    return () => {
      sigue.current = false
    }
  }, [])

  const { participantes } = viaje
  const juegan = participantes.filter(({ id }) => !fuera.includes(id))
  const texto = (elegido ?? mio).trim()
  const rueda = useRef(null)
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    rueda.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const entre = juegan.map(({ id }) => id)
    const { tirada } = await pedir(ruta, { method: 'POST', body: { texto, entre } })
    if (!sigue.current) return
    setGiro((antes) => giroHasta(entre.indexOf(tirada.elegida_id), entre.length, antes))
    await esperar(matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : DURACION + 300)
    if (!sigue.current) return
    setSalido({ persona: juegan.find(({ id }) => id === tirada.elegida_id), texto: tirada.texto })
    recargar()
  })
  const nombreDe = (id) => quienEs(viaje, id)?.nombre

  if (participantes.length < 2) return <Vacio icono="ruleta">Para girar la ruleta hace falta alguien más en el viaje.</Vacio>
  return (
    <form className="ruleta" onSubmit={enviar}>
      <div ref={rueda}>
        <Rueda gente={juegan} giro={giro} />
      </div>
      <fieldset className="frases en-juego" disabled={enviando}>
        <legend>¿Qué está en juego?</legend>
        {EN_JUEGO.map((opcion) => (
          <label key={opcion}>
            <input type="radio" name="en-juego" checked={elegido === opcion} onChange={() => setElegido(opcion)} />
            <span>{opcion}</span>
          </label>
        ))}
      </fieldset>
      <div className="campo">
        <label htmlFor="mio">O escribe otra cosa</label>
        <input
          id="mio"
          type="text"
          maxLength={LARGO_MAXIMO}
          placeholder="hacer la cena"
          value={mio}
          disabled={enviando}
          onFocus={() => mio && setElegido(null)}
          onChange={(event) => {
            setMio(event.target.value)
            setElegido(null)
          }}
        />
      </div>
      {participantes.length > 2 && (
        <fieldset className="quien-juega" disabled={enviando}>
          <legend>¿Quién juega?</legend>
          {participantes.map((persona) => {
            const juega = juegan.includes(persona)
            return (
              <label key={persona.id}>
                <input
                  type="checkbox"
                  checked={juega}
                  disabled={juega && juegan.length === 2}
                  onChange={() => setFuera(juega ? [...fuera, persona.id] : fuera.filter((id) => id !== persona.id))}
                />
                <Retrato persona={persona} vista="cara" alto={50} />
                <span>{persona.nombre}</span>
              </label>
            )
          })}
        </fieldset>
      )}
      {datos?.tiradas.length > 0 && (
        <section className="tiradas" aria-labelledby="tiradas">
          <h2 id="tiradas">Lo que ha salido</h2>
          <ul>
            {datos.tiradas.map((tirada) => (
              <li key={tirada.id}>
                <strong>
                  A {nombreDe(tirada.elegida_id) ?? 'alguien'} le toca {tirada.texto}
                </strong>
                <small>
                  {tirada.autora ? `Giró ${tirada.autora}, ` : ''}
                  {haceCuanto(tirada.created_at)}, entre {tirada.entre}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="personaje-pie">
        {(campos.texto || campos.entre || error) && (
          <p role="alert" className="error">
            {campos.texto ?? campos.entre ?? error}
          </p>
        )}
        <button disabled={enviando || !texto}>
          <Icono nombre="ruleta" />
          {enviando ? 'Girando…' : 'Girar'}
        </button>
      </div>
      {salido && <Resultado {...salido} onCerrar={() => setSalido(null)} />}
    </form>
  )
}

function RuletaPage() {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  return (
    <section>
      <Cabecera titulo="La ruleta" volver={`/viajes/${viajeId}/grupo`} a="Volver al grupo" />
      {datos ? <Ruleta viaje={datos.viaje} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default RuletaPage
