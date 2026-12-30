import { useRef, useState } from 'react'
import Icono from '../components/Icono.jsx'
import Foto from './Foto.jsx'
import { leerFoto } from './propias.js'

// Vista previa, fotos propuestas y, si 'propias', una del dispositivo. 'control' viene de useFoto.
function ElegirFoto({ control, viajeId, sitio, propias = true }) {
  const { foto, opciones, buscando, aviso, elegir, buscar } = control
  const entrada = useRef(null)
  const [texto, setTexto] = useState(null) // null: el sitio del formulario
  const [error, setError] = useState('')
  const consulta = texto ?? sitio

  async function abrir(event) {
    const archivo = event.target.files[0]
    event.target.value = ''
    if (!archivo) return
    setError('')
    try {
      elegir(await leerFoto(archivo))
    } catch (err) {
      setError(err.message)
    }
  }

  // No es un <form>: está dentro de otro
  function alPulsar(event) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (consulta.trim()) buscar(consulta)
  }

  return (
    <fieldset className="elegir-foto">
      <legend>Foto</legend>
      {foto && (
        <div className="elegida">
          <Foto foto={foto} viajeId={viajeId} />
          <button type="button" className="secundario solo-icono" onClick={() => elegir(null)} aria-label="Quitar la foto">
            <Icono nombre="papelera" />
          </button>
        </div>
      )}
      {opciones.length > 0 && (
        <ul className="opciones">
          {opciones.map((opcion, i) => (
            <li key={opcion.url}>
              <button
                type="button"
                aria-pressed={opcion.url === foto?.url}
                aria-label={`Foto ${i + 1}, de ${opcion.autor}`}
                onClick={() => elegir(opcion)}
              >
                <img src={opcion.url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="buscar-foto">
        <input
          type="text"
          value={consulta}
          onChange={(event) => setTexto(event.target.value)}
          onKeyDown={alPulsar}
          aria-label="Buscar fotos de"
          placeholder="Busca un sitio"
          maxLength={120}
          autoComplete="off"
        />
        <button
          type="button"
          className="secundario solo-icono"
          disabled={buscando || !consulta.trim()}
          onClick={() => buscar(consulta)}
          aria-label="Buscar fotos"
        >
          <Icono nombre="lupa" />
        </button>
        {propias && (
          <>
            <input ref={entrada} type="file" accept="image/*" hidden onChange={abrir} aria-label="Foto del dispositivo" />
            <button
              type="button"
              className="secundario solo-icono"
              onClick={() => entrada.current.click()}
              aria-label="Elegir una foto de mi dispositivo"
            >
              <Icono nombre="camara" />
            </button>
          </>
        )}
      </div>
      <p role="status" className="suave">
        {buscando ? 'Buscando fotos…' : aviso}
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </fieldset>
  )
}

export default ElegirFoto
