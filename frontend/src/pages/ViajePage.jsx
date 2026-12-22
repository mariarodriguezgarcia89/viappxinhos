import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Alojamientos from '../viajes/Alojamientos.jsx'
import Equipaje from '../viajes/Equipaje.jsx'
import FormularioViaje from '../viajes/FormularioViaje.jsx'
import Invitacion from '../viajes/Invitacion.jsx'
import Itinerario from '../viajes/Itinerario.jsx'
import { cuentaAtras, rango } from '../viajes/fechas.js'
import { useDatos } from '../viajes/useDatos.js'

function Participantes({ participantes }) {
  return (
    <ul className="participantes">
      {participantes.map((persona) => (
        <li key={persona.id}>
          {persona.avatar ? (
            <Avatar avatar={persona.avatar} />
          ) : (
            <span className="sin-avatar" aria-hidden="true">
              {[...persona.nombre][0].toUpperCase()}
            </span>
          )}
          {persona.nombre}
        </li>
      ))}
    </ul>
  )
}

function Grupo({ viaje }) {
  return (
    <section className="apartado" aria-label="Grupo">
      <Participantes participantes={viaje.participantes} />
      {viaje.codigo_invitacion && <Invitacion viaje={viaje} />}
    </section>
  )
}

// La primera es la que se ve al entrar en el viaje.
const APARTADOS = [
  { ruta: 'itinerario', nombre: 'Itinerario', Contenido: Itinerario },
  { ruta: 'alojamiento', nombre: 'Alojamiento', Contenido: Alojamientos },
  { ruta: 'equipaje', nombre: 'Equipaje', Contenido: Equipaje },
  { ruta: 'grupo', nombre: 'Grupo', Contenido: Grupo },
]

function Viaje({ viajeId, apartado }) {
  const { pedir } = useAuth()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  const [editando, setEditando] = useState(false)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { viaje } = datos
  const actual = APARTADOS.find(({ ruta }) => ruta === apartado) ?? APARTADOS[0]

  async function guardar(body) {
    await pedir(`/viajes/${viajeId}`, { method: 'PUT', body })
    setEditando(false)
    recargar()
  }

  return (
    <>
      {editando ? (
        <>
          <h1>Editar viaje</h1>
          <FormularioViaje viaje={viaje} boton="Guardar" onGuardar={guardar} onCancelar={() => setEditando(false)} />
        </>
      ) : (
        <header className="viaje-cabecera">
          <h1>{viaje.nombre}</h1>
          <p>{viaje.destino}</p>
          <p>{rango(viaje.fecha_inicio, viaje.fecha_fin)}</p>
          <p className="etiqueta">{cuentaAtras(viaje)}</p>
          <button type="button" className="secundario" onClick={() => setEditando(true)}>
            Editar viaje
          </button>
        </header>
      )}
      <nav className="pestanas" aria-label="Apartados del viaje">
        {APARTADOS.map(({ ruta, nombre }) => (
          <Link
            key={ruta}
            className="boton secundario"
            aria-current={ruta === actual.ruta ? 'page' : undefined}
            to={`/viajes/${viajeId}/${ruta}`}
            replace
          >
            {nombre}
          </Link>
        ))}
      </nav>
      <actual.Contenido viaje={viaje} />
    </>
  )
}

function ViajePage() {
  const { viajeId, apartado } = useParams()
  return (
    <article className="viaje">
      <p>
        <Link to="/">← Mis viajes</Link>
      </p>
      {/* La key hace que al pasar de un viaje a otro no se vean los datos del anterior */}
      <Viaje key={viajeId} viajeId={viajeId} apartado={apartado} />
    </article>
  )
}

export default ViajePage
