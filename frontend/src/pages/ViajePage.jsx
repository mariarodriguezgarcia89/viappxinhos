import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import EntradaAlbum from '../album/EntradaAlbum.jsx'
import Musica from '../musica/Musica.jsx'
import { useAuth } from '../auth/AuthContext.js'
import Cabecera from '../components/Cabecera.jsx'
import { useLlevar } from '../conexion/llevar.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import Foto from '../fotos/Foto.jsx'
import BorrarViaje from '../viajes/BorrarViaje.jsx'
import Equipaje from '../viajes/Equipaje.jsx'
import FormularioViaje from '../viajes/FormularioViaje.jsx'
import Gastos from '../viajes/Gastos.jsx'
import Invitacion from '../viajes/Invitacion.jsx'
import Itinerario from '../viajes/Itinerario.jsx'
import Participantes from '../viajes/Participantes.jsx'
import Reservas from '../viajes/Reservas.jsx'
import SalirDelViaje from '../viajes/SalirDelViaje.jsx'
import Tareas from '../viajes/Tareas.jsx'
import Votaciones from '../viajes/Votaciones.jsx'
import { APARTADOS } from '../viajes/apartados.js'
import { seVeEn } from '../viajes/avisos.js'
import { cuentaAtras, haTerminado, rango } from '../viajes/fechas.js'
import { useAvisos } from '../viajes/useAvisos.js'
import { useDatos } from '../viajes/useDatos.js'

function Grupo({ viaje, onCambio }) {
  return (
    <>
      <section className="apartado" aria-label="Grupo">
        <Participantes viaje={viaje} onCambio={onCambio} />
      </section>
      <EntradaAlbum viaje={viaje} />
      <Musica viaje={viaje} onCambio={onCambio} />
      <nav className="juegos" aria-label="Ruleta y premios">
        <Link to={`/viajes/${viaje.id}/ruleta`} data-juego="ruleta">
          <Icono nombre="ruleta" tam={48} />
          <strong>La ruleta</strong>
          <small>¿A quién le toca?</small>
        </Link>
        <Link to={`/viajes/${viaje.id}/premios`} data-juego="premios">
          <Icono nombre="trofeo" tam={48} />
          <strong>Premios</strong>
          <small>{haTerminado(viaje) ? 'Los sobres, por favor' : 'Se votan al final'}</small>
        </Link>
      </nav>
      <Votaciones viaje={viaje} />
      <Tareas viaje={viaje} />
      {viaje.codigo_invitacion && (
        <div className="apartado">
          <Invitacion viaje={viaje} />
        </div>
      )}
      <SalirDelViaje viaje={viaje} />
    </>
  )
}

const CONTENIDOS = { itinerario: Itinerario, reservas: Reservas, gastos: Gastos, equipaje: Equipaje, grupo: Grupo }

function Viaje({ viajeId, apartado }) {
  const { pedir } = useAuth()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  const guardado = useLlevar(datos?.viaje)
  const { avisos, marcarVistos } = useAvisos()
  const [editando, setEditando] = useState(false)
  const pedido = apartado === 'alojamiento' ? 'reservas' : apartado // enlaces de antes
  const actual = Object.hasOwn(CONTENIDOS, pedido ?? '') ? pedido : 'itinerario'
  const Contenido = CONTENIDOS[actual]

  // Entrar en un apartado cuenta como ver sus notificaciones. Si falla, siguen pendientes.
  const cargado = Boolean(datos)
  useEffect(() => {
    const deAqui = avisos?.filter((aviso) => seVeEn(aviso, viajeId, actual)) ?? []
    if (cargado && deAqui.length > 0) marcarVistos(deAqui).catch(() => {})
  }, [avisos, cargado, viajeId, actual, marcarVistos])

  if (!datos) {
    return (
      <>
        <Cabecera titulo="Viaje" />
        <EstadoCarga error={error} onReintentar={recargar} />
      </>
    )
  }
  const { viaje } = datos

  async function guardar(body) {
    await pedir(`/viajes/${viajeId}`, { method: 'PUT', body })
    setEditando(false)
    recargar()
  }

  return (
    <>
      {editando ? (
        <>
          <h1>Editar viaje</h1>
          <FormularioViaje viaje={viaje} boton="Guardar" onGuardar={guardar} onCancelar={() => setEditando(false)} />
          {viaje.rol === 'creadora' && <BorrarViaje viaje={viaje} />}
        </>
      ) : (
        <header className="viaje-cabecera">
          <div className="portada">
            <Foto foto={viaje.foto} viajeId={viaje.id}>
              <Paisaje id={viaje.id} />
            </Foto>
            <Link className="boton secundario solo-icono" to="/" aria-label="Volver a mis viajes">
              <Icono nombre="atras" />
            </Link>
            <button
              type="button"
              className="secundario solo-icono"
              aria-label="Editar viaje"
              onClick={() => setEditando(true)}
            >
              <Icono nombre="lapiz" />
            </button>
            <Link className="boton pegar-grito" to={`/viajes/${viajeId}/grito`}>
              <Icono nombre="megafono" />
              Pegar un grito
            </Link>
            <div className="sobre-foto">
              <p className="etiqueta">{cuentaAtras(viaje)}</p>
              <h1>{viaje.nombre}</h1>
              <p>
                {viaje.destino} · {rango(viaje.fecha_inicio, viaje.fecha_fin)}
              </p>
            </div>
          </div>
        </header>
      )}
      <nav className="pestanas" aria-label="Apartados del viaje">
        {Object.entries(APARTADOS).map(([ruta, { nombre, icono }]) => (
          <Link
            key={ruta}
            data-apartado={ruta}
            aria-current={ruta === actual ? 'page' : undefined}
            to={`/viajes/${viajeId}/${ruta}`}
            replace
          >
            <Icono nombre={icono} />
            {nombre}
          </Link>
        ))}
      </nav>
      <Contenido viaje={viaje} guardado={guardado} onCambio={recargar} />
    </>
  )
}

function ViajePage() {
  const { viajeId, apartado } = useParams()
  return (
    <article className="viaje">
      {/* La key hace que al pasar de un viaje a otro no se vean los datos del anterior */}
      <Viaje key={viajeId} viajeId={viajeId} apartado={apartado} />
    </article>
  )
}

export default ViajePage
