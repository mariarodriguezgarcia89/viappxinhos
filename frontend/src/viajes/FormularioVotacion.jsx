import { useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { useEnvio } from './useEnvio.js'

const MAXIMO = 10

function FormularioVotacion({ onGuardar, onCancelar }) {
  const [pregunta, setPregunta] = useState('')
  const [opciones, setOpciones] = useState(['', ''])
  const [varias, setVarias] = useState(false)
  const { enviando, error, campos, enviar } = useEnvio(() =>
    onGuardar({ pregunta, varias, opciones: opciones.filter((opcion) => opcion.trim()) }),
  )

  return (
    <form className="tarjeta" onSubmit={enviar} aria-label="Nueva votación">
      <CampoFormulario
        id="votacion-pregunta"
        etiqueta="Qué hay que decidir"
        placeholder="¿Dónde cenamos el sábado?"
        valor={pregunta}
        onChange={setPregunta}
        error={campos.pregunta}
        maxLength={120}
        autoComplete="off"
        autoFocus
      />
      {opciones.map((opcion, i) => (
        <CampoFormulario
          key={i}
          id={`votacion-opcion-${i}`}
          etiqueta={`Opción ${i + 1}`}
          valor={opcion}
          onChange={(valor) => setOpciones(opciones.map((otra, j) => (j === i ? valor : otra)))}
          maxLength={120}
          autoComplete="off"
          required={i < 2}
        />
      ))}
      {campos.opciones && <p className="error-campo">{campos.opciones}</p>}
      {opciones.length < MAXIMO && (
        <button type="button" className="secundario" onClick={() => setOpciones([...opciones, ''])}>
          <Icono nombre="mas" />
          Otra opción
        </button>
      )}
      <label className="campo-check">
        <input type="checkbox" checked={varias} onChange={(event) => setVarias(event.target.checked)} />
        <span>Se puede votar más de una</span>
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Empezar votación'}
        </button>
      </div>
    </form>
  )
}

export default FormularioVotacion
