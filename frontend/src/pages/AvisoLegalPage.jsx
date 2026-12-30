import { Link, useLocation } from 'react-router'
import Cabecera from '../components/Cabecera.jsx'
import Responsable from '../components/Responsable.jsx'

function AvisoLegalPage() {
  // Desde el perfil se vuelve al perfil
  const { state } = useLocation()
  return (
    <article className="legal">
      <Cabecera titulo="Aviso legal" volver={state?.desde} a="Volver" />
      <div className="tarjeta">
        <h2>Quién está detrás</h2>
        <Responsable />
        <p>
          viAppxiños es un proyecto personal, gratuito y sin publicidad, para organizar viajes en
          grupo.
        </p>
        <h2>Uso de la app</h2>
        <ul>
          <li>Cada persona responde de lo que escribe y de los enlaces que añade.</li>
          <li>No se puede usar para nada ilegal ni para guardar datos de otras personas sin su permiso.</li>
          <li>Quien tenga el enlace de invitación de un viaje puede entrar en él: compártelo solo con tu grupo.</li>
        </ul>
        <h2>Disponibilidad</h2>
        <p>
          La app se ofrece tal cual y puede fallar o dejar de estar disponible. Guarda aparte lo
          imprescindible, como reservas y billetes. Los enlaces llevan a páginas de terceros que no
          controlamos.
        </p>
        <h2>Código</h2>
        <p>
          El código tiene todos los derechos reservados y se puede ver en{' '}
          <a href="https://github.com/mariarodriguezgarcia89/viappxinhos" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          . Lo que escribes en tus viajes es tuyo.
        </p>
      </div>
      <Link className="boton secundario" to="/privacidad" state={state}>
        Privacidad
      </Link>
    </article>
  )
}

export default AvisoLegalPage
