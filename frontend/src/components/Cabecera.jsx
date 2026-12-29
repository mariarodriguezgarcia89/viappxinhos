import { Link } from 'react-router'
import Icono from './Icono.jsx'

// Título de una pantalla con su botón de volver.
function Cabecera({ titulo, volver = '/', a = 'Volver a mis viajes' }) {
  return (
    <header className="cabecera-pagina">
      <Link className="boton secundario solo-icono" to={volver} aria-label={a}>
        <Icono nombre="atras" />
      </Link>
      <h1>{titulo}</h1>
    </header>
  )
}

export default Cabecera
