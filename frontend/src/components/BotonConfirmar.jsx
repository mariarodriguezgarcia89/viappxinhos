import { useState } from 'react'
import Icono from './Icono.jsx'

// Para acciones sin vuelta atrás: el primer toque pregunta y el segundo la hace.
// 'claseConfirmar' cambia el rojo del segundo botón cuando no se borra nada.
// Con 'icono' se ve solo el dibujo y el texto queda para lectores de pantalla.
function BotonConfirmar({ children, icono, pregunta, confirmar, onConfirmar, disabled, claseConfirmar = 'peligro' }) {
  const [preguntando, setPreguntando] = useState(false)

  if (!preguntando) {
    return (
      <button
        type="button"
        className={icono ? 'secundario solo-icono' : 'secundario'}
        disabled={disabled}
        onClick={() => setPreguntando(true)}
      >
        {icono ? (
          <>
            <Icono nombre={icono} />
            <span className="solo-lector">{children}</span>
          </>
        ) : (
          children
        )}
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
          className={claseConfirmar}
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
