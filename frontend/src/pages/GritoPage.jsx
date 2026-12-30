import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import { completar } from '../avatar/piezas.js'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import { FRASES, LARGO_MAXIMO, esLargo } from '../gritos/frases.js'
import GritoEnPantalla from '../gritos/GritoEnPantalla.jsx'
import { useDatos } from '../viajes/useDatos.js'
import { useEnvio } from '../viajes/useEnvio.js'

const lista = new Intl.ListFormat('es', { type: 'conjunction' })

function Pegar({ viaje }) {
  const { usuaria, pedir } = useAuth()
  const [grupo, setGrupo] = useState(0)
  const [elegida, setElegida] = useState(FRASES[0].frases[0])
  const [mia, setMia] = useState('')
  const [probando, setProbando] = useState(false)
  const [soltado, setSoltado] = useState(false)

  const texto = (elegida ?? mia).trim()
  const resto = viaje.participantes.filter(({ id }) => id !== usuaria.id).map(({ nombre }) => nombre)
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    setSoltado(false)
    await pedir(`/viajes/${viaje.id}/gritos`, { method: 'POST', body: { texto } })
    setSoltado(true)
  })
  const acabar = useCallback(() => setProbando(false), [])
  const elegir = (frase) => {
    setElegida(frase)
    setSoltado(false)
  }

  return (
    <form className="pegar" onSubmit={enviar}>
      <div className="pegar-muestra">
        <Paisaje id={viaje.id} />
        <Avatar avatar={completar(usuaria.avatar)} vista="cuerpo" alto={244} parpadea />
        <p className={`pegar-bocadillo ${esLargo(texto) ? 'texto-largo' : ''}`}>{texto || '…'}</p>
      </div>

      <div className="personaje-partes" role="group" aria-label="Momentos">
        {FRASES.map(({ titulo }, i) => (
          <button key={titulo} type="button" className="secundario" aria-pressed={i === grupo} onClick={() => setGrupo(i)}>
            {titulo}
          </button>
        ))}
      </div>
      <fieldset className="frases">
        <legend className="solo-lector">{FRASES[grupo].titulo}</legend>
        {FRASES[grupo].frases.map((frase) => (
          <label key={frase}>
            <input type="radio" name="frase" checked={elegida === frase} onChange={() => elegir(frase)} />
            <span>{frase}</span>
          </label>
        ))}
      </fieldset>

      <div className="campo">
        <label htmlFor="mia">O escribe la tuya</label>
        <textarea
          id="mia"
          rows={2}
          maxLength={LARGO_MAXIMO}
          value={mia}
          onFocus={(event) => {
            // Si no, los botones de abajo lo tapan
            event.target.scrollIntoView({ block: 'center' })
            if (mia) elegir(null)
          }}
          onChange={(event) => {
            setMia(event.target.value)
            elegir(null)
          }}
        />
      </div>

      <div className="personaje-pie">
        {(campos.texto || error) && (
          <p role="alert" className="error">
            {campos.texto ?? error}
          </p>
        )}
        <p role="status" className={soltado || resto.length === 0 ? 'pegar-estado' : 'solo-lector'}>
          {soltado && `¡Soltado! Les saldrá a ${lista.format(resto)}.`}
          {resto.length === 0 && 'Todavía no hay nadie más en el viaje que pueda oírte.'}
        </p>
        <button type="button" className="secundario" disabled={!texto} onClick={() => setProbando(true)}>
          Probar
        </button>
        <button disabled={enviando || !texto || resto.length === 0}>
          <Icono nombre="megafono" />
          {enviando ? 'Soltando…' : 'Soltarlo'}
        </button>
      </div>
      {probando && <GritoEnPantalla grito={{ texto, autora: usuaria }} onFin={acabar} onCerrar={acabar} />}
    </form>
  )
}

function GritoPage() {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  return (
    <section>
      <Cabecera titulo="Pegar un grito" volver={`/viajes/${viajeId}`} a="Volver al viaje" />
      {datos ? <Pegar viaje={datos.viaje} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default GritoPage
