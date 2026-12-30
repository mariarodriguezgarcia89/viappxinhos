import { useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

// Corregir el texto o borrar. Van detrás del lápiz para no recargar la lista.
function Retocar({ elemento, onGuardar, onBorrar, onCerrar }) {
  const [texto, setTexto] = useState(elemento.texto)
  const { enviando, error, campos, enviar } = useEnvio(() => onGuardar(texto))
  return (
    <form className="retocar" onSubmit={enviar} aria-label={`Corregir ${elemento.texto}`}>
      <CampoFormulario
        id={`retocar-${elemento.id}`}
        etiqueta="Corregir"
        valor={texto}
        onChange={setTexto}
        error={campos.texto}
        maxLength={120}
        autoComplete="off"
        autoFocus
      />
      {error && !campos.texto && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="papelera" aria-label={`Borrar ${elemento.texto}`} onClick={onBorrar}>
          <Icono nombre="papelera" />
        </button>
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          Guardar
        </button>
      </div>
    </form>
  )
}

// Lista compartida para marcar, con quién se encarga de cada cosa. Sirve para el equipaje y las tareas.
// 'clave' es la ruta en la API y el nombre con el que llega la lista; 'vacio', { icono, texto }.
function Lista({ viaje, clave, etiqueta, vacio }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/${clave}`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [soloMias, setSoloMias] = useState(false)
  const [retocando, setRetocando] = useState(null)
  const formulario = useRef(null)

  const cambiarLista = (cambio) => cambiar((anterior) => ({ [clave]: cambio(anterior[clave]) }))

  const nuevo = useEnvio(async () => {
    const { elemento } = await pedir(ruta, { method: 'POST', body: { texto } })
    cambiarLista((lista) => [...lista, elemento])
    setTexto('')
    setSoloMias(false) // para que se vea lo que se acaba de añadir
    // Para seguir apuntando cosas sin volver a tocar el campo
    formulario.current?.querySelector('input').focus()
  })

  // Se ve al momento; si el servidor falla, se avisa y se vuelve a lo que haya guardado.
  async function alMomento(cambio, peticion) {
    setAviso('')
    cambiarLista(cambio)
    try {
      await peticion()
    } catch (err) {
      setAviso(err.message)
      recargar()
    }
  }
  const retocar = (id, cambio, camino, method) =>
    alMomento(
      (lista) => lista.map((elemento) => (elemento.id === id ? { ...elemento, ...cambio } : elemento)),
      () => pedir(`${ruta}/${id}${camino}`, { method, body: cambio }),
    )
  const marcar = ({ id }, hecho) => retocar(id, { hecho }, '', 'PATCH')
  const asignar = ({ id }, responsable) => retocar(id, { responsable }, '/responsable', 'PUT')
  async function corregir({ id }, nuevoTexto) {
    const { elemento } = await pedir(`${ruta}/${id}`, { method: 'PATCH', body: { texto: nuevoTexto } })
    cambiarLista((lista) => lista.map((otro) => (otro.id === id ? elemento : otro)))
    setRetocando(null)
  }
  const borrar = ({ id }) =>
    alMomento(
      (lista) => lista.filter((elemento) => elemento.id !== id),
      () => pedir(`${ruta}/${id}`, { method: 'DELETE' }),
    )

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const todas = datos[clave]
  const mias = todas.filter(({ responsable }) => responsable === usuaria.id)
  const filtrando = soloMias && mias.length > 0
  const lista = filtrando ? mias : todas
  const listos = lista.filter(({ hecho }) => hecho).length

  return (
    <>
      <form ref={formulario} className="anadir" onSubmit={nuevo.enviar}>
        <CampoFormulario
          id={`${clave}-texto`}
          etiqueta={etiqueta}
          valor={texto}
          onChange={setTexto}
          error={nuevo.campos.texto}
          maxLength={120}
          autoComplete="off"
        />
        <button type="submit" disabled={nuevo.enviando}>
          <Icono nombre="mas" />
          <span className="solo-lector">Añadir</span>
        </button>
      </form>
      {(aviso || (nuevo.error && !nuevo.campos.texto)) && (
        <p role="alert" className="error">
          {aviso || nuevo.error}
        </p>
      )}
      {mias.length > 0 && (
        <div className="filtro" role="group" aria-label="Qué se ve">
          <button type="button" aria-pressed={!filtrando} onClick={() => setSoloMias(false)}>
            Todo
          </button>
          <button type="button" aria-pressed={filtrando} onClick={() => setSoloMias(true)}>
            Lo mío ({mias.length})
          </button>
        </div>
      )}
      {todas.length === 0 ? (
        <Vacio icono={vacio.icono}>{vacio.texto}</Vacio>
      ) : (
        <div className="progreso">
          <p role="status">
            Listo: {listos} de {lista.length}
          </p>
          <span aria-hidden="true">
            <span style={{ width: `${(listos / lista.length) * 100}%` }} />
          </span>
        </div>
      )}
      <ul className="equipaje">
        {lista.map((elemento) =>
          elemento.id === retocando ? (
            <li key={elemento.id}>
              <Retocar
                elemento={elemento}
                onGuardar={(nuevoTexto) => corregir(elemento, nuevoTexto)}
                onBorrar={() => borrar(elemento)}
                onCerrar={() => setRetocando(null)}
              />
            </li>
          ) : (
            <li key={elemento.id} className={elemento.hecho ? 'hecho' : undefined}>
              <label>
                <input
                  type="checkbox"
                  checked={elemento.hecho}
                  onChange={(event) => marcar(elemento, event.target.checked)}
                />
                <span>{elemento.texto}</span>
              </label>
              <select
                aria-label={`Quién se encarga de ${elemento.texto}`}
                data-asignado={Boolean(elemento.responsable)}
                value={elemento.responsable ?? ''}
                onChange={(event) => asignar(elemento, event.target.value || null)}
              >
                <option value="">{elemento.responsable ? 'Nadie' : '¿Quién?'}</option>
                {viaje.participantes.map(({ id, nombre }) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
              <button type="button" aria-label={`Corregir o borrar ${elemento.texto}`} onClick={() => setRetocando(elemento.id)}>
                <Icono nombre="lapiz" />
              </button>
            </li>
          ),
        )}
      </ul>
    </>
  )
}

export default Lista
