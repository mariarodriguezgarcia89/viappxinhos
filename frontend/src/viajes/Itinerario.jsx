import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Mapa from '../mapa/Mapa.jsx'
import Cielo from '../tiempo/Cielo.jsx'
import { TIEMPOS } from '../tiempo/tiempo.js'
import { useTiempo } from '../tiempo/useTiempo.js'
import FormularioActividad from './FormularioActividad.jsx'
import { Actividad, Trayecto } from './Plan.jsx'
import TiraDias from './TiraDias.jsx'
import VistaPlanes from './VistaPlanes.jsx'
import { diaCorto, diasDelViaje, fechaDeHoy, numeroDeDia, partesDelDia, planesDelDia } from './fechas.js'
import { useDatos } from './useDatos.js'
import { useVista } from './useVista.js'

const DESLIZAR = 60 // píxeles para pasar de día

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
  const vista = useVista()
  // El día va en la dirección para que siga ahí al volver de otra pantalla
  const [parametros, setParametros] = useSearchParams()
  const [hacia, setHacia] = useState(null)
  const dedo = useRef(null)
  const arriba = useRef(null)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { actividades } = datos
  const dias = diasDelViaje(viaje, [
    ...actividades.map(({ fecha }) => fecha),
    ...transportes.map(({ fecha_salida }) => fecha_salida),
  ])

  const hoy = fechaDeHoy()
  const elegido = [parametros.get('dia'), hoy].find((dia) => dias.includes(dia)) ?? dias[0]
  const porDias = vista.planes === 'dias'

  function irA(dia) {
    if (!dia || dia === elegido) return
    setHacia(dia > elegido ? 'adelante' : 'atras')
    setEditando(null)
    setParametros({ dia }, { replace: true })
    // Al final de un día largo, el siguiente se empieza por el principio
    if (arriba.current.getBoundingClientRect().top < 0) arriba.current.scrollIntoView()
  }
  const vecino = (pasos) => dias[dias.indexOf(elegido) + pasos]

  async function guardar(body) {
    const { id } = editando
    await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    setEditando(null)
    if (porDias) setParametros({ dia: body.fecha }, { replace: true }) // por si se ha cambiado de día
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
  if (vista.enMapa) {
    return (
      <section className="apartado" aria-label="Itinerario">
        <VistaPlanes {...vista} />
        <Mapa viaje={viaje} actividades={actividades} transportes={transportes} />
      </section>
    )
  }
  const nuevaSinDia = editando && !editando.id && !dias.includes(editando.fecha)

  const tarjetaAhora = ahora && (
    <Cielo
      tipo={ahora.tipo}
      titulo={`Ahora en ${ahora.ciudad.split(',')[0]}`}
      detalles={[TIEMPOS[ahora.tipo]]}
      grados={ahora.grados}
    />
  )
  // El primer día que se ve al entrar lleva también el tiempo de ahora
  const deEntrada = dias.includes(hoy) ? hoy : dias[0]

  function pintarDia(dia) {
    const planes = planesDelDia(dia, actividades, transportes)
    const nueva = editando && !editando.id && editando.fecha === dia
    const numero = numeroDeDia(viaje, dia)
    const { weekday, day, month } = partesDelDia(dia)
    const tiempo = tiempoDe(dia)
    return (
      <section key={dia} className="dia" aria-label={diaCorto(dia)} data-hacia={(porDias && hacia) || undefined}>
        <header className="dia-cabecera">
          {!porDias && (
            <span className="hoja" aria-hidden="true">
              <span>{month}</span>
              {day}
            </span>
          )}
          <h2>
            {numero ? `Día ${numero}` : 'Fuera del viaje'}
            <small>{porDias ? `${weekday}, ${day} ${month}` : weekday}</small>
          </h2>
          {!nueva && (
            <button type="button" className="secundario" onClick={() => setEditando({ fecha: dia })}>
              <Icono nombre="mas" />
              Añadir<span className="solo-lector"> actividad el {diaCorto(dia)}</span>
            </button>
          )}
        </header>
        {tiempo ? (
          <Cielo
            tipo={tiempo.tipo}
            detalles={[
              tiempo.lluvia >= 20 && `${tiempo.tipo === 'lluvia' ? 'Probable al' : 'Lluvia'} ${tiempo.lluvia}\u00a0%`, // solo si hay que contar con ella
              tiempo.ciudad !== viaje.destino && tiempo.ciudad,
              porDias && ahora && dia === deEntrada && `Ahora mismo, ${Math.round(ahora.grados)}°`,
            ]}
            grados={tiempo.max}
            min={tiempo.min}
          />
        ) : (
          porDias && dia === deEntrada && tarjetaAhora
        )}
        {nueva && formulario()}
        {planes.length === 0 && !nueva && <p className="suave nada">Nada apuntado.</p>}
        {planes.map(({ transporte, actividad }) => {
          if (transporte) return <Trayecto key={transporte.id} transporte={transporte} viajeId={viaje.id} />
          if (editando?.id === actividad.id) return formulario()
          return (
            <Actividad
              key={actividad.id}
              actividad={actividad}
              viaje={viaje}
              onEditar={() => setEditando(actividad)}
              onBorrar={() => borrar(actividad.id)}
            />
          )
        })}
      </section>
    )
  }

  return (
    <section className="apartado" aria-label="Itinerario">
      <VistaPlanes {...vista} />
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      {porDias ? (
        elegido && (
          <div
            ref={arriba}
            className="un-dia"
            onTouchStart={({ touches, target }) => {
              // En la tira y en los campos, deslizar es otra cosa
              const vale = touches.length === 1 && !target.closest('.tira-dias, form')
              dedo.current = vale ? [touches[0].clientX, touches[0].clientY] : null
            }}
            onTouchEnd={({ changedTouches: [{ clientX, clientY }] }) => {
              if (!dedo.current || window.visualViewport?.scale > 1) return
              const [x, y] = [clientX - dedo.current[0], clientY - dedo.current[1]]
              dedo.current = null
              if (Math.abs(x) > DESLIZAR && Math.abs(x) > Math.abs(y) * 1.5) irA(vecino(x > 0 ? -1 : 1))
            }}
          >
            <TiraDias
              dias={dias}
              elegido={elegido}
              hoy={hoy}
              conPlanes={new Set(dias.filter((dia) => planesDelDia(dia, actividades, transportes).length > 0))}
              onElegir={irA}
            />
            {pintarDia(elegido)}
          </div>
        )
      ) : (
        <>
          {tarjetaAhora}
          {dias.map(pintarDia)}
        </>
      )}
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
