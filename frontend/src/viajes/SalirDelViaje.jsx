import { Link } from 'react-router'
import Retrato from '../avatar/Retrato.jsx'
import Icono from '../components/Icono.jsx'

// Final del apartado Grupo: quien ya se ha bajado, y bajarse. Borrar el viaje está en «Editar viaje».
function SalirDelViaje({ viaje }) {
  const { bajas = [], participantes } = viaje
  const ruta = `/viajes/${viaje.id}/baja`
  if (bajas.length === 0 && participantes.length < 2) return null
  return (
    <section className="apartado salir-del-viaje" aria-label="Bajas">
      {bajas.length > 0 && (
        <>
          <h2>Se han bajado</h2>
          <div>
            {bajas.map((persona) => (
              <Link key={persona.id} className="fila" to={`${ruta}/${persona.id}`}>
                <Retrato persona={persona} vista="cara" alto={50} />
                <span>
                  {persona.nombre}
                  <small>Ver lo que deja pendiente</small>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
      <div>
        {participantes.length > 1 && (
          <Link className="fila" to={ruta}>
            <Icono nombre="salir" />
            <span>
              ¿Alguien se cae del viaje?
              <small>Mira qué cambia, o bájate</small>
            </span>
          </Link>
        )}
      </div>
    </section>
  )
}

export default SalirDelViaje
