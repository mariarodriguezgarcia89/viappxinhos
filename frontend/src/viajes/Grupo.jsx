import { useAuth } from '../auth/AuthContext.js'
import Participantes from './Participantes.jsx'
import Puertas from './Puertas.jsx'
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
  const notas = Object.fromEntries(
    Object.keys(SECCIONES).map((id) => [
      id,
      pendiente[id] || (avisos.some((aviso) => seVeEn(aviso, viaje.id, id)) && 'Hay algo nuevo'),
    ]),
  )
  return (
    <>
      <section className="apartado" aria-label="Grupo">
        <Participantes viaje={viaje} onCambio={onCambio} />
      </section>
      <Puertas viaje={viaje} secciones={SECCIONES} notas={notas} aria-label="Cosas del grupo" />
      <SalirDelViaje viaje={viaje} />
    </>
  )
}

export default Grupo
