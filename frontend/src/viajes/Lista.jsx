import { useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

// Lista compartida para marcar, con quién se encarga de cada cosa. Sirve para el equipaje y las tareas.
// 'clave' es la ruta en la API y el nombre con el que llega la lista; 'vacio', { icono, texto }.
function Lista({ viaje, clave, etiqueta, vacio }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/${clave}`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [soloMias, setSoloMias] = useState(false)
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
        {lista.map((elemento) => (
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
            <button type="button" aria-label={`Borrar ${elemento.texto}`} onClick={() => borrar(elemento)}>
              <Icono nombre="papelera" />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export default Lista
