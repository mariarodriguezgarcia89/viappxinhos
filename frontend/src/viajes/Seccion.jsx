import { useParams } from 'react-router'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import { useVistos } from './useAvisos.js'
import { useDatos } from './useDatos.js'

const VOLVER = { grupo: 'Volver al grupo', gastos: 'Volver a los gastos' }

// Pantalla propia de algo del viaje, con su botón de volver al apartado del que cuelga.
// 'id' es el de secciones.js.
function Seccion({ id, titulo, Contenido, apartado = 'grupo' }) {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  useVistos(viajeId, id, Boolean(datos))
  return (
    <section className="seccion">
      <Cabecera titulo={titulo} volver={`/viajes/${viajeId}/${apartado}`} a={VOLVER[apartado]} />
      {datos ? <Contenido viaje={datos.viaje} onCambio={recargar} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default Seccion
