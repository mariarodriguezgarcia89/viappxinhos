import { useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

function Equipaje({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/equipaje`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const formulario = useRef(null)

  const cambiarLista = (cambio) => cambiar(({ equipaje }) => ({ equipaje: cambio(equipaje) }))

  const nuevo = useEnvio(async () => {
    const { elemento } = await pedir(ruta, { method: 'POST', body: { texto } })
    cambiarLista((lista) => [...lista, elemento])
    setTexto('')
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
  const marcar = ({ id }, hecho) =>
    alMomento(
      (lista) => lista.map((elemento) => (elemento.id === id ? { ...elemento, hecho } : elemento)),
      () => pedir(`${ruta}/${id}`, { method: 'PATCH', body: { hecho } }),
    )
  const borrar = ({ id }) =>
    alMomento(
      (lista) => lista.filter((elemento) => elemento.id !== id),
      () => pedir(`${ruta}/${id}`, { method: 'DELETE' }),
    )

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { equipaje } = datos
  const listos = equipaje.filter(({ hecho }) => hecho).length

  return (
    <section className="apartado" aria-label="Equipaje">
      <form ref={formulario} className="anadir" onSubmit={nuevo.enviar}>
        <CampoFormulario
          id="equipaje-texto"
          etiqueta="Qué hay que llevar"
          valor={texto}
          onChange={setTexto}
          error={nuevo.campos.texto}
          maxLength={120}
          autoComplete="off"
        />
        <button type="submit" disabled={nuevo.enviando}>
          Añadir
        </button>
      </form>
      {(aviso || (nuevo.error && !nuevo.campos.texto)) && (
        <p role="alert" className="error">
          {aviso || nuevo.error}
        </p>
      )}
      <p role="status">
        {equipaje.length === 0
          ? 'La lista está vacía. La ve y la edita todo el grupo.'
          : `${listos} de ${equipaje.length} ${equipaje.length === 1 ? 'listo' : 'listos'}`}
      </p>
      <ul className="equipaje">
        {equipaje.map((elemento) => (
          <li key={elemento.id} className={elemento.hecho ? 'hecho' : undefined}>
            <label>
              <input
                type="checkbox"
                checked={elemento.hecho}
                onChange={(event) => marcar(elemento, event.target.checked)}
              />
              <span>{elemento.texto}</span>
            </label>
            <button type="button" aria-label={`Borrar ${elemento.texto}`} onClick={() => borrar(elemento)}>
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Equipaje
