import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import FormularioAlojamiento from './FormularioAlojamiento.jsx'
import { diaCorto } from './fechas.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

function Alojamiento({ alojamiento, onEditar, onBorrar }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  return (
    <article className="tarjeta alojamiento">
      <h3>{alojamiento.nombre}</h3>
      <p>{alojamiento.direccion}</p>
      <p className="suave">
        Del {diaCorto(alojamiento.fecha_entrada)} al {diaCorto(alojamiento.fecha_salida)}
      </p>
      {alojamiento.enlace_reserva && (
        <a className="boton" href={alojamiento.enlace_reserva} target="_blank" rel="noopener noreferrer">
          Ver reserva<span className="solo-lector"> de {alojamiento.nombre} (se abre en otra pestaña)</span>
        </a>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onEditar}>
          Editar
        </button>
        <BotonConfirmar
          pregunta="¿Borrar este alojamiento? No se puede deshacer."
          confirmar="Sí, borrar"
          disabled={enviando}
          onConfirmar={enviar}
        >
          Borrar
        </BotonConfirmar>
      </div>
    </article>
  )
}

function Alojamientos({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/alojamientos`
  const { datos, error, recargar } = useDatos(ruta)
  // null: ninguno · 'nuevo' · id del que se está editando
  const [editando, setEditando] = useState(null)

  const guardar = (id) => async (body) => {
    await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    setEditando(null)
    recargar()
  }
  const borrar = async (id) => {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    recargar()
  }

  return (
    <section className="apartado">
      <h2>Alojamiento</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.alojamientos.length === 0 && editando !== 'nuevo' && <p>Todavía no hay ningún alojamiento.</p>}
      {datos?.alojamientos.map((alojamiento) =>
        editando === alojamiento.id ? (
          <FormularioAlojamiento
            key={alojamiento.id}
            alojamiento={alojamiento}
            viaje={viaje}
            onGuardar={guardar(alojamiento.id)}
            onCancelar={() => setEditando(null)}
          />
        ) : (
          <Alojamiento
            key={alojamiento.id}
            alojamiento={alojamiento}
            onEditar={() => setEditando(alojamiento.id)}
            onBorrar={() => borrar(alojamiento.id)}
          />
        ),
      )}
      {editando === 'nuevo' && (
        <FormularioAlojamiento viaje={viaje} onGuardar={guardar()} onCancelar={() => setEditando(null)} />
      )}
      {datos && editando === null && (
        <button type="button" onClick={() => setEditando('nuevo')}>
          Añadir alojamiento
        </button>
      )}
    </section>
  )
}

export default Alojamientos
