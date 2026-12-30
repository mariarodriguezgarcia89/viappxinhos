import { Link, useLocation } from 'react-router'
import Cabecera from '../components/Cabecera.jsx'
import Responsable from '../components/Responsable.jsx'

function PrivacidadPage() {
  // Desde el perfil se vuelve al perfil
  const { state } = useLocation()
  return (
    <article className="legal">
      <Cabecera titulo="Política de privacidad" volver={state?.desde} a="Volver" />
      <div className="tarjeta">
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
          <li>
            El personaje que te crees: solo las piezas y los colores que elijas. Si dices cómo vas hoy en un viaje (ojeras,
            resaca…), lo ve su grupo durante un día.
          </li>
          <li>
            Los viajes, actividades, alojamientos, tareas, votaciones y listas de equipaje que crees o edites, de qué te
            encargas y qué votas. Tu voto lo ve el resto del viaje. Los gritos se borran cuando los ha visto todo el grupo
            o, como mucho, a los siete días.
          </li>
          <li>
            Si cargas el PDF de una reserva, los datos que guardes en el formulario. El archivo se lee en tu
            dispositivo: no se envía ni se guarda, y no recogemos datos de pago.
          </li>
          <li>
            Los transportes y los billetes que subas, en PDF o en foto. Suelen llevar tu nombre y a veces tu DNI:
            los puede abrir todo el grupo del viaje. Los que sean tuyos se borran con tu cuenta o si te bajas del viaje.
          </li>
          <li>
            Los documentos que subas a un viaje, como entradas o seguros. Tú eliges si los ve todo el grupo o solo tú; los
            que son solo para ti se borran con tu cuenta o si te bajas del viaje.
          </li>
          <li>
            Los gastos compartidos: qué se pagó, cuánto, quién y entre quiénes. La app solo hace las cuentas: no
            mueve dinero ni pide datos bancarios.
          </li>
          <li>
            Si te bajas de un viaje, su grupo sigue viendo tu nombre y tu personaje junto a los gastos y las reservas que
            compartíais. Si borras tu cuenta, dejan de verse.
          </li>
          <li>
            Las fotos que subas. La app las reduce en tu dispositivo y les quita los datos ocultos, como el
            lugar donde se hicieron.
          </li>
          <li>
            Los avisos de lo que hace cada persona en un viaje, para el resto del grupo. Se borran en
            cuanto cada cual los ve.
          </li>
          <li>
            Lo que sale en la ruleta, que ve el grupo, y a quién votas en los premios del viaje. Ese voto es secreto: el
            grupo solo ve quién gana y con cuántos votos.
          </li>
          <li>La fecha en la que aceptaste esta política.</li>
          <li>Registros técnicos del servidor, con la dirección IP, para detectar fallos y abusos.</li>
        </ul>
        <p>
          No hay publicidad ni herramientas de seguimiento. En tu dispositivo se guarda lo necesario para mantener tu sesión abierta, tu email si marcas «Recordarme» y una copia de tus viajes, con sus billetes y documentos, para verlos sin conexión. Esa copia se borra al cerrar sesión.
        </p>
        <h2>Para qué los usamos</h2>
        <p>
          Solo para darte el servicio que pides al crear la cuenta y para mantenerlo seguro. No se
          venden ni se usan para nada más.
        </p>
        <h2>Quién los ve</h2>
        <p>
          Las personas de cada viaje ven tu nombre, tu personaje y lo que hay en ese viaje, incluidos el
          número y el PIN de las reservas que añadas. Tu email no se les enseña.
        </p>
        <p>
          Las fotos que añadas a un viaje o a su álbum las ve su grupo, que también puede descargarlas. Las del álbum las
          puedes borrar tú o quien organiza, y se van con tu cuenta; si te bajas del viaje, se quedan. Antes de subir fotos
          de otras personas, pregúntales. La que pongas en la cabecera de tu inicio, solo tú.
        </p>
        <p>
          Las fotos de lugares son de Wikimedia Commons; la «i» de cada una dice de quién es y su licencia. Al buscarlas, tu navegador le envía el nombre del sitio,
          y al verlas, tu dirección IP, como en cualquier página web. No le mandamos tu nombre ni tu cuenta.
        </p>
        <p>
          El mapa es de OpenStreetMap y los sitios se buscan con Photon, de komoot. Al abrirlo, tu navegador les pide
          las imágenes y les envía los lugares de los planes y las direcciones de las reservas, junto con tu
          dirección IP. La ciudad se busca con Open-Meteo. No les mandamos tu nombre ni tu cuenta. Lo encontrado se guarda para no volver a buscarlo.
        </p>
        <p>
          Puede que alguien de tu grupo te haya dejado hecho tu personaje antes de que tuvieras cuenta. Para saber que es
          para ti se guarda una huella de tu email, no el email, y se borra cuando te registras.
        </p>
        <p>
          Si en el mapa pulsas «Dónde estoy», tu ubicación se usa en tu dispositivo para enseñártela mientras lo tienes
          abierto. Si enciendes «Avísame al pasar cerca», también mientras uses la app durante un viaje, para compararla con vuestros planes. No la guardamos ni la ve tu grupo, pero el mapa pide a OpenStreetMap las imágenes de esa zona.
        </p>
        <p>
          La previsión del tiempo es de Open-Meteo. Al abrir el itinerario o el grupo de un viaje, tu navegador
          le pregunta dónde están las ciudades del viaje y qué tiempo hace allí, con tu dirección IP. Si no conoce
          alguna, se busca con Photon. No les mandamos tu nombre ni tu cuenta.
        </p>
        <p>
          El cambio de moneda es de Frankfurter. Al apuntar un gasto en otra moneda o usar el conversor, tu navegador
          le pide a cuánto está esa moneda ese día, con tu dirección IP. No le mandamos el importe.
        </p>
        <p>
          Al poner la lista de Spotify de un viaje, tu navegador le pregunta a Spotify cómo se llama, con tu dirección IP.
          El resto del grupo solo se conecta con Spotify si pulsa el enlace.
        </p>
        <p>
          Si activas las notificaciones, guardamos la dirección que da tu navegador para avisar a ese dispositivo. Los
          avisos llegan cifrados a través del servicio de tu navegador (Google, Apple, Mozilla o Microsoft). Al
          desactivarlas o borrar tu cuenta, se borra esa dirección.
        </p>
        <p>
          Si pides recuperar la contraseña o la cambias, el correo te lo manda Brevo, una empresa francesa que recibe
          tu email solo para eso.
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
          Al hacerlo se borran tus datos, los avisos que hablan de ti y los viajes en los que solo
          estabas tú. Lo que añadiste a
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
      </div>
      <Link className="boton secundario" to="/aviso-legal" state={state}>
        Aviso legal
      </Link>
    </article>
  )
}

export default PrivacidadPage
