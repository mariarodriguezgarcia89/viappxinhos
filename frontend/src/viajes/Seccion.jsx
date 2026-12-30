import { useParams } from 'react-router'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import { useVistos } from './useAvisos.js'
import { useDatos } from './useDatos.js'

// Pantalla propia de algo del grupo, con su botón de volver. 'id' es el de secciones.js.
function Seccion({ id, titulo, Contenido }) {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  useVistos(viajeId, id, Boolean(datos))
  return (
    <section className="seccion">
      <Cabecera titulo={titulo} volver={`/viajes/${viajeId}/grupo`} a="Volver al grupo" />
      {datos ? <Contenido viaje={datos.viaje} onCambio={recargar} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default Seccion
