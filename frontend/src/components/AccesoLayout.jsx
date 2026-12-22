import EnlacesLegales from './EnlacesLegales.jsx'
import EscenaCosta from './EscenaCosta.jsx'

// Diseño común de las pantallas de acceso (login y registro).
function AccesoLayout({ titulo, children }) {
  return (
    <div className="acceso">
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
          <EnlacesLegales />
        </div>
      </section>
    </div>
  )
}

export default AccesoLayout
