import { useState } from 'react'
import Icono from '../components/Icono.jsx'

// Un código que hay que enseñar o teclear, con su botón de copiar. Va dentro de .claves
function Clave({ nombre, valor }) {
  const [aviso, setAviso] = useState('')

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor)
      setAviso('Copiado')
    } catch {
      setAviso('No se ha podido copiar')
    }
  }

  return (
    <div>
      <p>
        <span>{nombre}</span>
        <strong>{valor}</strong>
      </p>
      <p role="status" className="suave">
        {aviso}
      </p>
      <button type="button" className="secundario solo-icono" onClick={copiar} aria-label={`Copiar ${nombre.toLowerCase()}`}>
        <Icono nombre="copiar" />
      </button>
    </div>
  )
}

export default Clave
