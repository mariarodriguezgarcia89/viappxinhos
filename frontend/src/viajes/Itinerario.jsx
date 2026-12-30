import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Foto from '../fotos/Foto.jsx'
import Mapa from '../mapa/Mapa.jsx'
import Cielo from '../tiempo/Cielo.jsx'
import { TIEMPOS } from '../tiempo/tiempo.js'
import { useTiempo } from '../tiempo/useTiempo.js'
import FormularioActividad from './FormularioActividad.jsx'
import { diaCorto, diasDelViaje, numeroDeDia, partesDelDia } from './fechas.js'
import { ICONO_TIPO, TIPOS } from './tipos.js'
import { TRANSPORTES, comoLlegar } from './transportes.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

// Resumen de un transporte en su día. Se cambia desde Reservas.
function Trayecto({ transporte, viajeId }) {
  const { icono, nombre } = TRANSPORTES[transporte.tipo]
  return (
    <Link className="tarjeta trayecto-dia" to={`/viajes/${viajeId}/reservas`}>
      <span className="loseta-icono">
        <Icono nombre={icono} />
      </span>
      <span>
        <small>
          {transporte.hora_salida && <strong>{transporte.hora_salida} · </strong>}
          {transporte.compania ?? nombre}
        </small>
        {transporte.origen} → {transporte.destino}
      </span>
      <Icono nombre="adelante" />
    </Link>
  )
}

function Actividad({ actividad, viaje, onEditar, onBorrar }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  return (
    <article className="tarjeta actividad" data-tipo={actividad.tipo}>
      {actividad.foto && (
        <div className="tarjeta-foto">
          <Foto foto={actividad.foto} viajeId={viaje.id} />
        </div>
      )}
      <header>
        <span className="loseta-icono">
          <Icono nombre={ICONO_TIPO[actividad.tipo]} />
        </span>
        <div>
          <p className="suave">
            {actividad.hora && <strong>{actividad.hora} · </strong>}
            {TIPOS[actividad.tipo]}
          </p>
          <h3>{actividad.titulo}</h3>
        </div>
      </header>
      {actividad.lugar && (
        <a className="dato" href={comoLlegar(actividad.lugar, viaje.destino)} target="_blank" rel="noopener noreferrer">
          <Icono nombre="pin" />
          <span>
            {actividad.lugar} <strong>Cómo llegar</strong>
          </span>
        </a>
      )}
      {actividad.nota && <p className="nota suave">{actividad.nota}</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="acciones">
        {actividad.enlace && (
          <a className="boton secundario" href={actividad.enlace} target="_blank" rel="noopener noreferrer">
            <Icono nombre="abrir" />
            Abrir enlace<span className="solo-lector"> de {actividad.titulo} (en otra pestaña)</span>
          </a>
        )}
        <button type="button" className="secundario solo-icono" onClick={onEditar} aria-label="Editar">
          <Icono nombre="lapiz" />
        </button>
        <BotonConfirmar
          icono="papelera"
          pregunta="¿Borrar esta actividad? No se puede deshacer."
          confirmar="Sí, borrar"
          disabled={enviando}
          onConfirmar={enviar}
        >
          Borrar
        </BotonConfirmar>
      </div>
    </article>
  )
}

const SIN_TRANSPORTES = []

function Itinerario({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/actividades`
  const { datos, error, recargar } = useDatos(ruta)
  // Si fallan, el itinerario se ve igual
  const transportes = useDatos(`/viajes/${viaje.id}/transportes`).datos?.transportes ?? SIN_TRANSPORTES
  const { tiempoDe, ahora } = useTiempo(viaje, transportes)
  // null: nada · { fecha }: nueva en ese día · actividad: la que se edita
  const [editando, setEditando] = useState(null)
  const [enMapa, setEnMapa] = useState(false)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { actividades } = datos
  const dias = diasDelViaje(viaje, [
    ...actividades.map(({ fecha }) => fecha),
    ...transportes.map(({ fecha_salida }) => fecha_salida),
  ])

  async function guardar(body) {
    const { id } = editando
    await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    setEditando(null)
    recargar()
  }
  async function borrar(id) {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    recargar()
  }
  const formulario = () => (
    <FormularioActividad
      key={editando.id ?? editando.fecha}
      actividad={editando}
      viaje={viaje}
      onGuardar={guardar}
      onCancelar={() => setEditando(null)}
    />
  )
  const vistas = (
    <div className="filtro" role="group" aria-label="Cómo se ve">
      <button type="button" aria-pressed={!enMapa} onClick={() => setEnMapa(false)}>
        <Icono nombre="calendario" />
        Por días
      </button>
      <button type="button" aria-pressed={enMapa} onClick={() => setEnMapa(true)}>
        <Icono nombre="pin" />
        Mapa
      </button>
    </div>
  )
  if (enMapa) {
    return (
      <section className="apartado" aria-label="Itinerario">
        {vistas}
        <Mapa viaje={viaje} actividades={actividades} transportes={transportes} />
      </section>
    )
  }
  const nuevaSinDia = editando && !editando.id && !dias.includes(editando.fecha)

  return (
    <section className="apartado" aria-label="Itinerario">
      {vistas}
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      {ahora && (
        <Cielo
          tipo={ahora.tipo}
          titulo={`Ahora en ${ahora.ciudad.split(',')[0]}`}
          detalles={[TIEMPOS[ahora.tipo]]}
          grados={ahora.grados}
        />
      )}
      {dias.map((dia) => {
        const delDia = actividades.filter(({ fecha }) => fecha === dia)
        const trayectos = transportes.filter(({ fecha_salida }) => fecha_salida === dia)
        const nueva = editando && !editando.id && editando.fecha === dia
        const numero = numeroDeDia(viaje, dia)
        const { weekday, day, month } = partesDelDia(dia)
        const tiempo = tiempoDe(dia)
        return (
          <section key={dia} className="dia" aria-label={diaCorto(dia)}>
            <header className="dia-cabecera">
              <span className="hoja" aria-hidden="true">
                <span>{month}</span>
                {day}
              </span>
              <h2>
                {numero ? `Día ${numero}` : 'Fuera del viaje'}
                <small>{weekday}</small>
              </h2>
              {!nueva && (
                <button type="button" className="secundario" onClick={() => setEditando({ fecha: dia })}>
                  <Icono nombre="mas" />
                  Añadir<span className="solo-lector"> actividad el {diaCorto(dia)}</span>
                </button>
              )}
            </header>
            {tiempo && (
              <Cielo
                tipo={tiempo.tipo}
                detalles={[
                  tiempo.lluvia >= 20 && `${tiempo.tipo === 'lluvia' ? 'Probable al' : 'Lluvia'} ${tiempo.lluvia}\u00a0%`, // solo si hay que contar con ella
                  tiempo.ciudad !== viaje.destino && tiempo.ciudad,
                ]}
                grados={tiempo.max}
                min={tiempo.min}
              />
            )}
            {trayectos.map((transporte) => (
              <Trayecto key={transporte.id} transporte={transporte} viajeId={viaje.id} />
            ))}
            {delDia.length === 0 && trayectos.length === 0 && !nueva && <p className="suave nada">Nada apuntado.</p>}
            {delDia.map((actividad) =>
              editando?.id === actividad.id ? (
                formulario()
              ) : (
                <Actividad
                  key={actividad.id}
                  actividad={actividad}
                  viaje={viaje}
                  onEditar={() => setEditando(actividad)}
                  onBorrar={() => borrar(actividad.id)}
                />
              ),
            )}
            {nueva && formulario()}
          </section>
        )
      })}
      {/* Viajes largos: no se pintan los días vacíos, así que hace falta otra forma de añadir */}
      {!dias.includes(viaje.fecha_inicio) && !nuevaSinDia && (
        <button type="button" onClick={() => setEditando({ fecha: viaje.fecha_inicio })}>
          Añadir actividad
        </button>
      )}
      {nuevaSinDia && formulario()}
      {(ahora || dias.some(tiempoDe)) && (
        <p className="suave prevision">
          Previsión del tiempo de{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">
            Open-Meteo
          </a>
        </p>
      )}
    </section>
  )
}

export default Itinerario
