import { useRef, useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { prepararArchivo } from './billetes.js'
import { CLASES, nombreDeArchivo } from './documentos.js'
import { useEnvio } from './useEnvio.js'

const MAXIMO_MB = 4

// Con 'documento' se corrigen los datos de uno que ya está; el archivo no cambia.
function FormularioDocumento({ documento, onGuardar, onCancelar }) {
  const entrada = useRef(null)
  const [archivo, setArchivo] = useState(null)
  const [clase, setClase] = useState(documento?.clase ?? 'entrada')
  const [nombre, setNombre] = useState(documento?.nombre ?? '')
  const [soloYo, setSoloYo] = useState(documento?.solo_yo ? 'si' : 'no')
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    if (documento) return onGuardar({ clase, nombre, compartir: soloYo === 'no' })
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
      aria-label={documento ? 'Editar documento' : 'Nuevo documento'}
      onSubmit={(event) => {
        event.preventDefault()
        enviar()
      }}
    >
      {!documento && (
        <>
          <input ref={entrada} type="file" accept="application/pdf,.pdf,image/*" hidden onChange={elegir} aria-label="Archivo del documento" />
          <button type="button" className="secundario elegir-archivo" onClick={() => entrada.current.click()}>
            <Icono nombre={archivo ? 'hecho' : 'documento'} tam={36} />
            <span>{archivo ? archivo.name : 'Elegir PDF o foto'}</span>
          </button>
        </>
      )}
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
      {/* Lo que ya es del grupo no se le quita */}
      {(!documento || documento.solo_yo) && (
        <CampoFormulario id="documento-quien" etiqueta="Quién lo ve" como="select" valor={soloYo} onChange={setSoloYo}>
          <option value="no">Todo el grupo</option>
          <option value="si">Solo yo</option>
        </CampoFormulario>
      )}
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
