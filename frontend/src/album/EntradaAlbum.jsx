import { Link } from 'react-router'
import Icono from '../components/Icono.jsx'
import { useDatos } from '../viajes/useDatos.js'
import Mini from './Mini.jsx'

const ULTIMAS = 4

// La puerta al álbum desde el viaje, con las últimas fotos.
function EntradaAlbum({ viaje }) {
  const ruta = `/viajes/${viaje.id}/album`
  const fotos = useDatos(ruta).datos?.fotos ?? []
  return (
    <Link className="entrada-album" to={ruta}>
      <Icono nombre="camara" tam={36} />
      <span>
        <strong>Álbum de fotos</strong>
        <small>
          {fotos.length === 0 ? 'Las de todo el grupo, juntas' : fotos.length === 1 ? '1 foto' : `${fotos.length} fotos`}
        </small>
      </span>
      {fotos.length > 0 && (
        <span className="entrada-album-fotos" aria-hidden="true">
          {fotos.slice(-ULTIMAS).map(({ id }) => (
            <Mini key={id} ruta={`${ruta}/${id}/mini`} />
          ))}
        </span>
      )}
    </Link>
  )
}

export default EntradaAlbum
