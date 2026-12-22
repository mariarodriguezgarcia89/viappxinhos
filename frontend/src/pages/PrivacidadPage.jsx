import { Link } from 'react-router'
import Responsable from '../components/Responsable.jsx'

function PrivacidadPage() {
  return (
    <article className="tarjeta legal">
      <h1>Política de privacidad</h1>
      <p>
        viAppxiños es una aplicación privada para organizar viajes. Esta página explica qué datos
        se guardan, para qué y cómo borrarlos.
      </p>
      <h2>Quién es responsable</h2>
      <Responsable />
      <h2>Qué datos guardamos</h2>
      <ul>
        <li>Tu nombre y tu email, para identificarte dentro de la app.</li>
        <li>Tu contraseña, transformada con bcrypt: nadie puede leerla.</li>
        <li>El personaje que te crees: solo las piezas y los colores que elijas.</li>
        <li>Los viajes, actividades, alojamientos y listas de equipaje que crees o edites.</li>
        <li>La fecha en la que aceptaste esta política.</li>
        <li>Registros técnicos del servidor, con la dirección IP, para detectar fallos y abusos.</li>
      </ul>
      <p>
        No hay publicidad ni herramientas de seguimiento. En tu navegador solo se guarda lo
        necesario para mantener tu sesión abierta.
      </p>
      <h2>Para qué los usamos</h2>
      <p>
        Solo para darte el servicio que pides al crear la cuenta y para mantenerlo seguro. No se
        venden ni se usan para nada más.
      </p>
      <h2>Quién los ve</h2>
      <p>
        Las personas de cada viaje ven tu nombre, tu personaje y lo que hay en ese viaje. Tu email
        no se les enseña.
      </p>
      <h2>Dónde se guardan</h2>
      <p>
        La base de datos (Neon) y el servidor (Render) están en Frankfurt, en la Unión Europea. La
        web la sirve Vercel. Las tres son empresas de Estados Unidos que tratan los datos por
        encargo nuestro, así que podría haber accesos desde allí. La conexión va siempre cifrada
        por HTTPS.
      </p>
      <h2>Hasta cuándo</h2>
      <p>
        Mientras tengas cuenta. Puedes borrarla cuando quieras desde <Link to="/cuenta">Mi cuenta</Link>.
        Al hacerlo se borran tus datos y los viajes en los que solo estabas tú. Lo que añadiste a
        viajes compartidos se queda para el resto del grupo, sin tu nombre. Las copias de seguridad
        y los registros técnicos pueden tardar unos días más en desaparecer.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes pedir ver tus datos, corregirlos, borrarlos, llevártelos, o limitar su uso y oponerte
        a él, escribiendo al contacto de arriba. Si crees que no se han respetado, puedes reclamar
        ante la{' '}
        <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">
          Agencia Española de Protección de Datos
        </a>
        .
      </p>
      <p>Para crear una cuenta tienes que haber cumplido 14 años.</p>
      <p className="enlaces">
        <Link to="/">Volver a la app</Link>
        <Link to="/aviso-legal">Aviso legal</Link>
      </p>
    </article>
  )
}

export default PrivacidadPage
