import { useRef, useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { prepararArchivo } from './billetes.js'
import { CLASES, nombreDeArchivo } from './documentos.js'
import { useEnvio } from './useEnvio.js'

const MAXIMO_MB = 4

function FormularioDocumento({ onGuardar, onCancelar }) {
  const entrada = useRef(null)
  const [archivo, setArchivo] = useState(null)
  const [clase, setClase] = useState('entrada')
  const [nombre, setNombre] = useState('')
  const [soloYo, setSoloYo] = useState('no')
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    if (!archivo) throw new Error('Elige el PDF o la foto.')
    const formulario = new FormData()
    formulario.set('archivo', await prepararArchivo(archivo, MAXIMO_MB))
    formulario.set('clase', clase)
    formulario.set('nombre', nombre)
    formulario.set('solo_yo', soloYo)
    await onGuardar(formulario)
  })

  function elegir(event) {
    const elegido = event.target.files[0]
    event.target.value = ''
    if (!elegido) return
    setArchivo(elegido)
    if (!nombre) setNombre(nombreDeArchivo(elegido.name))
  }

  return (
    <form
      className="tarjeta"
      onSubmit={(event) => {
        event.preventDefault()
        enviar()
      }}
    >
      <input ref={entrada} type="file" accept="application/pdf,.pdf,image/*" hidden onChange={elegir} aria-label="Archivo del documento" />
      <button type="button" className="secundario elegir-archivo" onClick={() => entrada.current.click()}>
        <Icono nombre={archivo ? 'hecho' : 'documento'} tam={36} />
        <span>{archivo ? archivo.name : 'Elegir PDF o foto'}</span>
      </button>
      <fieldset className="tipos">
        <legend>Qué es</legend>
        {Object.entries(CLASES).map(([valor, { nombre: titulo, icono }]) => (
          <label key={valor}>
            <input type="radio" name="clase" value={valor} checked={clase === valor} onChange={() => setClase(valor)} />
            <span>
              <Icono nombre={icono} />
              {titulo}
            </span>
          </label>
        ))}
      </fieldset>
      <CampoFormulario
        id="documento-nombre"
        etiqueta="Nombre"
        valor={nombre}
        onChange={setNombre}
        error={campos.nombre}
        maxLength={60}
        placeholder="Entradas del Coliseo"
      />
      <CampoFormulario id="documento-quien" etiqueta="Quién lo ve" como="select" valor={soloYo} onChange={setSoloYo}>
        <option value="no">Todo el grupo</option>
        <option value="si">Solo yo</option>
      </CampoFormulario>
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
          {enviando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

export default FormularioDocumento
