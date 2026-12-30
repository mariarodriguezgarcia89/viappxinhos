import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Icono from '../components/Icono.jsx'
import Participantes from './Participantes.jsx'
import SalirDelViaje from './SalirDelViaje.jsx'
import { seVeEn } from './avisos.js'
import { SECCIONES } from './secciones.js'
import { useAvisos } from './useAvisos.js'
import { useDatos } from './useDatos.js'

// Lo que está esperando a quien mira. Lo demás se ve al entrar.
function usePendiente(viaje) {
  const { usuaria } = useAuth()
  const votaciones = useDatos(`/viajes/${viaje.id}/votaciones`).datos?.votaciones ?? []
  const tareas = useDatos(`/viajes/${viaje.id}/tareas`).datos?.tareas ?? []
  const sinVotar = votaciones.filter(
    ({ cerrada, opciones }) => !cerrada && !opciones.some(({ votos }) => votos.includes(usuaria.id)),
  ).length
  const mias = tareas.filter(({ hecho, responsable }) => !hecho && responsable === usuaria.id).length
  return {
    votaciones: sinVotar > 0 && (sinVotar === 1 ? 'Falta tu voto' : `Te faltan ${sinVotar}`),
    tareas: mias > 0 && (mias === 1 ? '1 es tuya' : `${mias} son tuyas`),
  }
}

// La gente y una puerta para cada cosa. Aquí no se enseña lo que hay dentro, para que se vea de un vistazo.
function Grupo({ viaje, onCambio }) {
  const pendiente = usePendiente(viaje)
  const { avisos = [] } = useAvisos()
  return (
    <>
      <section className="apartado" aria-label="Grupo">
        <Participantes viaje={viaje} onCambio={onCambio} />
      </section>
      <nav className="puertas" aria-label="Cosas del grupo">
        {Object.entries(SECCIONES).map(([id, { nombre, icono }]) => {
          const nuevo = avisos.some((aviso) => seVeEn(aviso, viaje.id, id))
          const nota = pendiente[id] || (nuevo && 'Hay algo nuevo')
          return (
            <Link key={id} to={`/viajes/${viaje.id}/${id}`} data-seccion={id}>
              <Icono nombre={icono} tam={48} />
              <strong>{nombre}</strong>
              {nota && <small>{nota}</small>}
            </Link>
          )
        })}
      </nav>
      <SalirDelViaje viaje={viaje} />
    </>
  )
}

export default Grupo
