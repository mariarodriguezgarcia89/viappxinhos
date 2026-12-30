import Musica from '../musica/Musica.jsx'
import Invitacion from '../viajes/Invitacion.jsx'
import Lista from '../viajes/Lista.jsx'
import Seccion from '../viajes/Seccion.jsx'
import Votaciones from '../viajes/Votaciones.jsx'

const SIN_TAREAS = { icono: 'hecho', texto: 'Comprar entradas, llamar al hotel… Apúntalo y decid quién se encarga.' }
const Tareas = ({ viaje }) => (
  <div className="apartado">
    <Lista viaje={viaje} clave="tareas" etiqueta="Qué hay que hacer" vacio={SIN_TAREAS} />
  </div>
)

export const MusicaPage = () => <Seccion id="musica" titulo="La música del viaje" Contenido={Musica} />
export const VotacionesPage = () => <Seccion id="votaciones" titulo="Votaciones" Contenido={Votaciones} />
export const TareasPage = () => <Seccion id="tareas" titulo="Tareas" Contenido={Tareas} />
export const InvitarPage = () => <Seccion id="invitar" titulo="Invitar" Contenido={Invitacion} />
