import { Link } from 'react-router'
import EnlacesLegales from './EnlacesLegales.jsx'
import EscenaCosta, { Pinar } from './EscenaCosta.jsx'

// Diseño común de las pantallas de acceso (login y registro).
// 'cambio' lleva a la otra: { pregunta, texto, ruta, state }.
function AccesoLayout({ titulo, tipo, cambio, children }) {
  return (
    <div className={`acceso acceso-${tipo}`}>
      <header className="acceso-portada">
        <div className="acceso-marca">
          <h1>viAppxiños</h1>
          <p>Organiza tus viajes en un solo sitio.</p>
        </div>
        <EscenaCosta />
      </header>
      <section className="acceso-panel">
        <div className="acceso-contenido">
          <h2>{titulo}</h2>
          {children}
          <div className="acceso-cambio">
            <p>{cambio.pregunta}</p>
            <Link className="boton secundario" to={cambio.ruta} state={cambio.state}>
              {cambio.texto}
            </Link>
          </div>
        </div>
        <footer className="acceso-pie">
          <Pinar />
          <EnlacesLegales />
        </footer>
      </section>
    </div>
  )
}

export default AccesoLayout
