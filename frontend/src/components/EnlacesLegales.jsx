import { Link } from 'react-router'

function EnlacesLegales() {
  return (
    <nav className="enlaces" aria-label="Información legal">
      <Link to="/privacidad">Privacidad</Link>
      <Link to="/aviso-legal">Aviso legal</Link>
    </nav>
  )
}

export default EnlacesLegales
