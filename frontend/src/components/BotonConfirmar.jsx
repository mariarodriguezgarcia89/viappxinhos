import { useState } from 'react'

// Para acciones sin vuelta atrás: el primer toque pregunta y el segundo la hace.
function BotonConfirmar({ children, pregunta, confirmar, onConfirmar, disabled }) {
  const [preguntando, setPreguntando] = useState(false)

  if (!preguntando) {
    return (
      <button type="button" className="secundario" disabled={disabled} onClick={() => setPreguntando(true)}>
        {children}
      </button>
    )
  }
  return (
    <div className="confirmar" role="group" aria-label={pregunta}>
      <p role="status">{pregunta}</p>
      <div className="botones">
        <button type="button" className="secundario" autoFocus onClick={() => setPreguntando(false)}>
          Cancelar
        </button>
        <button
          type="button"
          className="peligro"
          disabled={disabled}
          onClick={() => {
            setPreguntando(false)
            onConfirmar()
          }}
        >
          {confirmar}
        </button>
      </div>
    </div>
  )
}

export default BotonConfirmar
