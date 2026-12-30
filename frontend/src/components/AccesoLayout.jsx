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
          <h1>
            <img src="/logo.svg" width="520" height="132" alt="viAppxiños" />
          </h1>
          <p>
            <strong>Amigos de ida y vuelta</strong>
            <span>Viajad juntos y seguid hablándoos después</span>
          </p>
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
