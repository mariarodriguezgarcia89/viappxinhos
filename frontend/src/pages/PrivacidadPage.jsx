import { Link } from 'react-router'

// Versión básica. Antes de abrir la app a más gente hay que completarla
// con los datos de la responsable y revisarla.
function PrivacidadPage() {
  return (
    <article className="tarjeta">
      <h1>Política de privacidad</h1>
      <p>
        viAppxiños es una aplicación privada para organizar viajes. Esta página explica
        qué datos se guardan y para qué.
      </p>
      <h2>Qué datos guardamos</h2>
      <ul>
        <li>Tu nombre y tu email, para identificarte dentro de la app.</li>
        <li>Tu contraseña, cifrada con bcrypt: nadie puede leerla.</li>
        <li>El personaje que te crees: solo las piezas y los colores que elijas.</li>
        <li>Los viajes, actividades, alojamientos y listas de equipaje que crees o edites.</li>
        <li>La fecha en la que aceptaste esta política.</li>
      </ul>
      <h2>Para qué los usamos</h2>
      <p>
        Solo para que la app funcione y puedas compartir viajes con las personas que invites. No se
        venden ni se ceden a terceros, ni se usan para publicidad.
      </p>
      <h2>Dónde se guardan</h2>
      <p>
        En servidores de la Unión Europea (base de datos en Frankfurt). La conexión siempre va
        cifrada por HTTPS.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes pedir en cualquier momento acceder a tus datos, corregirlos o borrar tu cuenta y
        todos sus datos.
      </p>
      <p>
        <Link to="/registro">Volver al registro</Link>
      </p>
    </article>
  )
}

export default PrivacidadPage
