import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import FormularioVotacion from './FormularioVotacion.jsx'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

const lista = new Intl.ListFormat('es')

function Votacion({ votacion, participantes, bajas = [], yo, onVotar, onCorregir, onCerrar, onBorrar }) {
  const cierre = useEnvio(() => onCerrar(!votacion.cerrada))
  const borrado = useEnvio(onBorrar)
  const [fallo, setFallo] = useState('')
  const [corrigiendo, setCorrigiendo] = useState(false)
  const { opciones, varias, cerrada } = votacion
  const ocupado = cierre.enviando || borrado.enviando

  const nombres = (ids) => lista.format([...participantes, ...bajas].filter(({ id }) => ids.includes(id)).map(({ nombre }) => nombre))
  const mias = opciones.filter(({ votos }) => votos.includes(yo)).map(({ id }) => id)
  const faltan = participantes.filter(({ id }) => !opciones.some(({ votos }) => votos.includes(id)))
  const maximo = Math.max(...opciones.map(({ votos }) => votos.length))
  const ganan = maximo > 0 ? opciones.filter(({ votos }) => votos.length === maximo) : []

  async function votar(id, elegida) {
    setFallo('')
    const resto = varias ? mias.filter((otra) => otra !== id) : []
    try {
      await onVotar(elegida ? [...resto, id] : resto)
    } catch (err) {
      setFallo(err.message)
    }
  }

  let estado
  if (!cerrada) estado = faltan.some(({ id }) => id === yo) ? 'Falta tu voto' : null
  else if (ganan.length === 0) estado = 'Sin votos'
  else estado = ganan.length === 1 ? `Gana ${ganan[0].texto}` : 'Empate'

  if (corrigiendo) {
    return (
      <FormularioVotacion
        votacion={votacion}
        onGuardar={async (cambios) => {
          await onCorregir(cambios)
          setCorrigiendo(false)
        }}
        onCancelar={() => setCorrigiendo(false)}
      />
    )
  }

  return (
    <article className="tarjeta votacion" data-cerrada={cerrada} aria-label={votacion.pregunta}>
      <header>
        <h2>{votacion.pregunta}</h2>
        {estado && <span className="etiqueta">{estado}</span>}
      </header>
      <fieldset disabled={cerrada}>
        <legend>{cerrada ? 'Votación cerrada' : varias ? 'Elige las que quieras' : 'Elige una'}</legend>
        {opciones.map(({ id, texto, votos }) => (
          <label key={id} data-gana={cerrada && ganan.some((otra) => otra.id === id)}>
            <span
              className="barra-votos"
              aria-hidden="true"
              style={{ width: `${Math.min(1, votos.length / participantes.length) * 100}%` }}
            />
            <input
              type={varias ? 'checkbox' : 'radio'}
              name={votacion.id}
              checked={mias.includes(id)}
              onChange={(event) => votar(id, event.target.checked)}
            />
            <span className="opcion">
              {texto}
              {votos.length > 0 && <small>{nombres(votos)}</small>}
            </span>
            <strong>
              {votos.length}
              <span className="solo-lector">{votos.length === 1 ? ' voto' : ' votos'}</span>
            </strong>
          </label>
        ))}
      </fieldset>
      {!cerrada && (
        <p className="suave">
          {faltan.length === 0 ? 'Ya ha votado todo el grupo.' : `Por votar: ${nombres(faltan.map(({ id }) => id))}`}
        </p>
      )}
      {(fallo || cierre.error || borrado.error) && (
        <p role="alert" className="error">
          {fallo || cierre.error || borrado.error}
        </p>
      )}
      <div className="acciones">
        {cerrada ? (
          <button type="button" className="secundario" disabled={ocupado} onClick={cierre.enviar}>
            Volver a abrir
          </button>
        ) : (
          <BotonConfirmar
            pregunta="Ya no se podrá votar y el grupo verá el resultado."
            confirmar="Cerrar"
            claseConfirmar=""
            disabled={ocupado}
            onConfirmar={cierre.enviar}
          >
            Cerrar votación
          </BotonConfirmar>
        )}
        {!cerrada && (
          <button
            type="button"
            className="secundario solo-icono"
            aria-label={`Corregir ${votacion.pregunta}`}
            disabled={ocupado}
            onClick={() => setCorrigiendo(true)}
          >
            <Icono nombre="lapiz" />
          </button>
        )}
        <BotonConfirmar
          icono="papelera"
          pregunta="¿Borrar esta votación y sus votos? No se puede deshacer."
          confirmar="Sí, borrar"
          disabled={ocupado}
          onConfirmar={borrado.enviar}
        >
          Borrar votación
        </BotonConfirmar>
      </div>
    </article>
  )
}

function Votaciones({ viaje }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/votaciones`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const [creando, setCreando] = useState(false)

  async function crear(body) {
    await pedir(ruta, { method: 'POST', body })
    setCreando(false)
    recargar()
  }
  async function corregir(id, body) {
    await pedir(`${ruta}/${id}`, { method: 'PUT', body })
    await recargar()
  }
  async function cerrar(id, cerrada) {
    await pedir(`${ruta}/${id}`, { method: 'PATCH', body: { cerrada } })
    recargar()
  }
  async function borrar(id) {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    recargar()
  }
  // Se ve al momento; si falla, se vuelve a lo que haya guardado.
  async function votar(id, elegidas) {
    const conMiVoto = (opcion) => {
      const resto = opcion.votos.filter((quien) => quien !== usuaria.id)
      return { ...opcion, votos: elegidas.includes(opcion.id) ? [...resto, usuaria.id] : resto }
    }
    cambiar(({ votaciones }) => ({
      votaciones: votaciones.map((v) => (v.id === id ? { ...v, opciones: v.opciones.map(conMiVoto) } : v)),
    }))
    try {
      await pedir(`${ruta}/${id}/voto`, { method: 'PUT', body: { opciones: elegidas } })
    } catch (err) {
      recargar()
      throw err
    }
  }

  return (
    <div className="apartado">
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.votaciones.length === 0 && !creando && (
        <Vacio icono="urna">¿No hay acuerdo? Ponlo a votación.</Vacio>
      )}
      {creando ? (
        <FormularioVotacion onGuardar={crear} onCancelar={() => setCreando(false)} />
      ) : (
        datos && (
          <button type="button" onClick={() => setCreando(true)}>
            <Icono nombre="mas" />
            Nueva votación
          </button>
        )
      )}
      {datos?.votaciones.map((votacion) => (
        <Votacion
          key={votacion.id}
          votacion={votacion}
          participantes={viaje.participantes}
          bajas={viaje.bajas}
          yo={usuaria.id}
          onVotar={(elegidas) => votar(votacion.id, elegidas)}
          onCorregir={(cambios) => corregir(votacion.id, cambios)}
          onCerrar={(cerrada) => cerrar(votacion.id, cerrada)}
          onBorrar={() => borrar(votacion.id)}
        />
      ))}
    </div>
  )
}

export default Votaciones
