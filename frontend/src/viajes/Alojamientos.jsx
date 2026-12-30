import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import Alojamiento from './Alojamiento.jsx'
import FormularioAlojamiento from './FormularioAlojamiento.jsx'
import { useDatos } from './useDatos.js'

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

  const mantener = async (id) => {
    await pedir(`${ruta}/${id}/mantener`, { method: 'POST' })
    recargar()
  }

  return (
    <section className="apartado" aria-labelledby="alojamiento-titulo">
      <h2 id="alojamiento-titulo">Alojamiento</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.alojamientos.length === 0 && editando !== 'nuevo' && (
        <Vacio icono="cama">Todavía no hay ningún alojamiento.</Vacio>
      )}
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
            viaje={viaje}
            onEditar={() => setEditando(alojamiento.id)}
            onBorrar={() => borrar(alojamiento.id)}
            onMantener={() => mantener(alojamiento.id)}
          />
        ),
      )}
      {editando === 'nuevo' && (
        <FormularioAlojamiento viaje={viaje} onGuardar={guardar()} onCancelar={() => setEditando(null)} />
      )}
      {datos && editando === null && (
        <button type="button" onClick={() => setEditando('nuevo')}>
          <Icono nombre="mas" />
          Añadir alojamiento
        </button>
      )}
    </section>
  )
}

export default Alojamientos
