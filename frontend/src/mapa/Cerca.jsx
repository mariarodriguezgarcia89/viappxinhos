import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Icono from '../components/Icono.jsx'
import { fechaDeHoy } from '../viajes/fechas.js'
import { ICONO_TIPO } from '../viajes/tipos.js'
import { comoLlegar } from '../viajes/transportes.js'
import { useDatos } from '../viajes/useDatos.js'
import { cuandoToca, elMasCercano, guardarAvisados, leerAvisados, ponerCerca, porHacer, useCerca } from './cerca.js'
import { distancia, metrosEntre, useUbicacion } from './ubicacion.js'
import { useCoordenadas } from './useCoordenadas.js'
import { useSituar } from './useSituar.js'

function Aviso({ viajeId, actividad, punto, yo, onCerrar }) {
  const { id, titulo, tipo, fecha } = actividad
  useEffect(() => {
    guardarAvisados([...leerAvisados(), id])
    // Hasta que se toca la pantalla el navegador no deja vibrar
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(200)
  }, [id])
  return (
    <aside className="cerca" role="status">
      <span className="loseta-icono">
        <Icono nombre={ICONO_TIPO[tipo]} />
      </span>
      <p>
        <small>Estás a {distancia(metrosEntre(yo, punto))} de</small>
        <Link to={`/viajes/${viajeId}/itinerario?dia=${fecha}`} onClick={onCerrar}>
          {titulo}
        </Link>
        <small>Lo tenéis para {cuandoToca(actividad)}</small>
      </p>
      <button type="button" className="secundario solo-icono" aria-label="Cerrar" onClick={onCerrar}>
        <Icono nombre="cerrar" />
      </button>
      <a className="boton" href={comoLlegar(`${punto.lat},${punto.lng}`)} target="_blank" rel="noopener noreferrer">
        <Icono nombre="mapa" />
        Cómo llegar<span className="solo-lector"> (se abre en otra pestaña)</span>
      </a>
    </aside>
  )
}

const SIN_ACTIVIDADES = []
const OTRA_VEZ = 60000 // dentro de un edificio puede no haber señal: se vuelve a probar

function Vigia({ viaje }) {
  const actividades = useDatos(`/viajes/${viaje.id}/actividades`).datos?.actividades ?? SIN_ACTIVIDADES
  const { hay, puntos, guardar } = useCoordenadas(viaje.id)
  const { punto: yo, fallo, sinPermiso, pedir } = useUbicacion()
  const [avisados, setAvisados] = useState(leerAvisados)
  const [aviso, setAviso] = useState(null)

  // Los planes nuevos también valen aunque nadie haya abierto el mapa desde entonces
  const sitios = useMemo(
    () => actividades.filter(({ lugar }) => lugar).map(({ lugar }) => ({ texto: lugar, ciudad: viaje.destino })),
    [actividades, viaje.destino],
  )
  useSituar({ sitios, puntos, listo: hay, guardar })

  // Sin nada cerca de lo que avisar no se gasta batería
  const ahora = new Date()
  const planes = porHacer(actividades, fechaDeHoy(), ahora.getHours() * 60 + ahora.getMinutes())
  const hayPlanes = planes.some(({ lugar, titulo }) => puntos.get(lugar ?? titulo)?.lat != null)
  useEffect(() => {
    if (hayPlanes) pedir()
  }, [hayPlanes, pedir])
  useEffect(() => {
    if (sinPermiso) ponerCerca(false)
    if (!fallo || sinPermiso) return
    const reloj = setTimeout(pedir, OTRA_VEZ)
    return () => clearTimeout(reloj)
  }, [fallo, sinPermiso, pedir])

  // Una vez en pantalla se queda hasta que se cierra, aunque se pase de largo
  const cercano = aviso ? null : elMasCercano(planes, puntos, yo, avisados)
  if (cercano) setAviso(cercano)
  if (!aviso || !yo) return null
  return (
    <Aviso
      key={aviso.actividad.id}
      viajeId={viaje.id}
      {...aviso}
      yo={yo}
      onCerrar={() => {
        setAvisados([...avisados, aviso.actividad.id])
        setAviso(null)
      }}
    />
  )
}

function EnMarcha() {
  const hoy = fechaDeHoy()
  const viajes = useDatos('/viajes').datos?.viajes ?? []
  return viajes
    .filter(({ fecha_inicio: inicio, fecha_fin: fin }) => inicio <= hoy && hoy <= fin)
    .map((viaje) => <Vigia key={viaje.id} viaje={viaje} />)
}

// Avisa al pasar cerca de un plan, en cualquier pantalla, si se ha pedido y hay un viaje en marcha. Solo con
// la app abierta: una web no puede saber dónde está el móvil si no la está usando.
function Cerca() {
  const { usuaria } = useAuth()
  const encendido = useCerca()
  return usuaria && encendido && <EnMarcha key={usuaria.id} />
}

export default Cerca
