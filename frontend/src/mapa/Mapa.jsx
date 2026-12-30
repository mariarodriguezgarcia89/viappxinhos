import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import { diaCorto, haTerminado, numeroDeDia } from '../viajes/fechas.js'
import { ICONO_TIPO } from '../viajes/tipos.js'
import { TRANSPORTES, comoLlegar } from '../viajes/transportes.js'
import { useDatos } from '../viajes/useDatos.js'
import { buscarCiudad } from './buscar.js'
import { ponerCerca, useCerca } from './cerca.js'
import { distancia, metrosEntre, useUbicacion } from './ubicacion.js'
import { useCoordenadas } from './useCoordenadas.js'
import { useSituar } from './useSituar.js'

// La librería del mapa solo se descarga al abrirlo
const LienzoMapa = lazy(() => import('./LienzoMapa.jsx'))

// Todo lo que tiene sitio en el mapa. 'texto' es lo que se busca y con lo que se guarda el punto; sin
// 'ciudad' no se busca solo (un plan sin lugar escrito) y se puede colocar a mano.
function reunir(viaje, actividades, alojamientos, transportes) {
  return [
    ...actividades.map((a) => ({
      id: a.id,
      tipo: a.tipo,
      icono: ICONO_TIPO[a.tipo],
      titulo: a.titulo,
      lugar: a.lugar,
      fecha: a.fecha,
      cuando: [diaCorto(a.fecha), a.hora].filter(Boolean).join(' · '),
      texto: a.lugar ?? a.titulo,
      ciudad: a.lugar && viaje.destino,
    })),
    ...alojamientos.map((a) => ({
      id: a.id,
      tipo: 'alojamiento',
      icono: 'cama',
      titulo: a.nombre,
      lugar: a.direccion,
      cuando: `${diaCorto(a.fecha_entrada)} – ${diaCorto(a.fecha_salida)}`,
      texto: a.direccion,
      ciudad: viaje.destino,
    })),
    ...transportes
      .filter((t) => t.punto_salida)
      .map((t) => ({
        id: t.id,
        tipo: 'transporte',
        icono: TRANSPORTES[t.tipo].icono,
        titulo: `${t.origen} → ${t.destino}`,
        lugar: t.punto_salida,
        fecha: t.fecha_salida,
        cuando: [diaCorto(t.fecha_salida), t.hora_salida].filter(Boolean).join(' · '),
        // Con el origen: en dos ciudades puede haber una «Estación central»
        texto: t.punto_salida.toLowerCase().includes(t.origen.toLowerCase())
          ? t.punto_salida
          : `${t.punto_salida}, ${t.origen}`,
        // «Oporto» a secas puede ser otro: si es el del viaje, con su país
        ciudad: viaje.destino.toLowerCase().includes(t.origen.toLowerCase()) ? viaje.destino : t.origen,
      })),
  ]
}

// Para que el mensaje no se quede fuera de la pantalla
const aLaVista = (nodo) => nodo?.scrollIntoView({ block: 'center', behavior: 'smooth' })

function Mapa({ viaje, actividades, transportes }) {
  const { hay, puntos, guardar, error, recargar } = useCoordenadas(viaje.id)
  const reservas = useDatos(`/viajes/${viaje.id}/alojamientos`)
  const alojamientos = reservas.datos?.alojamientos
  const [dia, setDia] = useState(null) // null: todos
  const [elegido, setElegido] = useState(null)
  const [colocando, setColocando] = useState(null)
  const [centro, setCentro] = useState(null)
  const [fallo, setFallo] = useState('')
  const ubicacion = useUbicacion()
  const [centrarme, setCentrarme] = useState(0)
  const [pedidaPor, setPedidaPor] = useState(null) // lo que falla se dice al lado de lo que se ha tocado
  const avisarCerca = useCerca()
  const { sinPermiso } = ubicacion
  useEffect(() => {
    if (sinPermiso) ponerCerca(false)
  }, [sinPermiso])

  const sitios = useMemo(
    () => reunir(viaje, actividades, alojamientos ?? [], transportes),
    [viaje, actividades, alojamientos, transportes],
  )
  const listo = Boolean(hay && (reservas.datos || reservas.error))

  const siguiente = useSituar({ sitios, puntos, listo, guardar })

  // Sin ningún punto todavía, al menos se ve la ciudad
  const vacio = listo && !siguiente && !sitios.some((sitio) => puntos.get(sitio.texto)?.lat != null)
  useEffect(() => {
    if (!vacio) return
    let cancelado = false
    buscarCiudad(viaje.destino)
      .then((lugar) => {
        if (!cancelado) setCentro(lugar)
      })
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [vacio, viaje.destino])

  // El alojamiento sale todos los días. Lo que cae en el mismo sitio comparte pin.
  const pines = useMemo(() => {
    const porSitio = new Map()
    for (const sitio of sitios) {
      const punto = puntos.get(sitio.texto)
      if (punto?.lat == null || (dia && sitio.fecha && sitio.fecha !== dia)) continue
      const clave = `${punto.lat},${punto.lng}`
      const pin = porSitio.get(clave) ?? { clave, ...punto, sitios: [] }
      pin.sitios.push(sitio)
      porSitio.set(clave, pin)
    }
    return [...porSitio.values()].map((pin) => ({
      ...pin,
      tipo: pin.sitios[0].tipo,
      icono: pin.sitios[0].icono,
      titulo: pin.sitios.map(({ titulo }) => titulo).join(', '),
      cuantos: pin.sitios.length,
      lejos: pin.sitios.every(({ tipo }) => tipo === 'transporte'),
    }))
  }, [sitios, puntos, dia])

  if (!hay) return <EstadoCarga error={error} onReintentar={recargar} />

  const dias = [...new Set(sitios.map(({ fecha }) => fecha).filter(Boolean))].sort()
  const sinSituar = sitios.filter((sitio) => sitio !== siguiente && puntos.get(sitio.texto)?.lat == null)
  const pendientes = siguiente ? sinSituar.filter(({ ciudad, texto }) => !ciudad || puntos.has(texto)) : sinSituar
  const abierto = pines.find(({ clave }) => clave === elegido)

  function empezarAColocar(sitio) {
    setFallo('')
    setColocando(sitio)
    document.querySelector('.mapa')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  async function colocar(punto) {
    setFallo('')
    try {
      await guardar(colocando.texto, punto, true)
      setElegido(`${punto.lat},${punto.lng}`)
      setColocando(null)
    } catch (err) {
      setFallo(err.message)
    }
  }

  const falloUbicacion = (quien) =>
    ubicacion.fallo &&
    pedidaPor === quien && (
      <p ref={aLaVista} role="alert" className="error">
        {ubicacion.fallo}
      </p>
    )

  return (
    <>
      {dias.length > 1 && (
        <div className="filtro dias-mapa" role="group" aria-label="Qué día se ve">
          {[null, ...dias].map((fecha) => (
            <button key={fecha} type="button" aria-pressed={dia === fecha} onClick={() => setDia(fecha)}>
              {fecha === null ? 'Todo' : numeroDeDia(viaje, fecha) ? `Día ${numeroDeDia(viaje, fecha)}` : diaCorto(fecha)}
            </button>
          ))}
        </div>
      )}
      <Suspense fallback={<div className="mapa" />}>
        <div className="con-ubicacion">
          <LienzoMapa
            pines={pines}
            elegido={elegido}
            onElegir={setElegido}
            centro={centro}
            yo={ubicacion.punto}
            centrarme={centrarme}
            colocando={colocando?.titulo}
            onColocar={colocar}
            onCancelar={() => setColocando(null)}
          />
          {!colocando && (
            <button
              type="button"
              className="secundario donde-estoy"
              aria-busy={ubicacion.pidiendo && !ubicacion.punto}
              onClick={() => {
                setPedidaPor('mapa')
                ubicacion.pedir()
                setCentrarme((n) => n + 1)
              }}
            >
              <Icono nombre="diana" />
              {ubicacion.pidiendo && !ubicacion.punto ? 'Buscándote…' : 'Dónde estoy'}
            </button>
          )}
        </div>
      </Suspense>
      {falloUbicacion('mapa')}
      {fallo && (
        <p role="alert" className="error">
          {fallo}
        </p>
      )}
      {!colocando && !haTerminado(viaje) && (
        <button
          type="button"
          role="switch"
          aria-checked={avisarCerca}
          className="fila avisar-cerca"
          onClick={() => {
            ponerCerca(!avisarCerca)
            setPedidaPor('cerca')
            if (!avisarCerca) ubicacion.pedir() // aquí se pide el permiso, y se ve si falla
          }}
        >
          <Icono nombre="campana" />
          <span>
            Avísame al pasar cerca
            <small>Durante el viaje, con la app abierta</small>
          </span>
          <span className="interruptor" aria-hidden="true" />
        </button>
      )}
      {falloUbicacion('cerca')}
      {siguiente && (
        <p role="status" className="suave">
          Buscando {siguiente.lugar}…
        </p>
      )}
      {!colocando &&
        abierto?.sitios.map((sitio) => (
          <article key={sitio.id} className="tarjeta sitio-mapa" data-tipo={sitio.tipo}>
            <span className="loseta-icono">
              <Icono nombre={sitio.icono} />
            </span>
            <div>
              <h3>{sitio.titulo}</h3>
              <p className="suave">
                {sitio.cuando}
                {ubicacion.punto && ` · a ${distancia(metrosEntre(ubicacion.punto, abierto))} de ti`}
              </p>
              {sitio.lugar && <p>{sitio.lugar}</p>}
            </div>
            <div className="acciones">
              <a
                className="boton"
                href={comoLlegar(`${abierto.lat},${abierto.lng}`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icono nombre="mapa" />
                Cómo llegar<span className="solo-lector"> a {sitio.titulo} (se abre en otra pestaña)</span>
              </a>
              <button type="button" className="secundario" onClick={() => empezarAColocar(sitio)}>
                Mover<span className="solo-lector"> {sitio.titulo}</span>
              </button>
            </div>
          </article>
        ))}
      {!colocando && pendientes.length > 0 && listo && (
        <div className="tarjeta sin-situar">
          <h3>Sin situar</h3>
          <ul>
            {pendientes.map((sitio) => (
              <li key={sitio.id}>
                <span>
                  {sitio.titulo}
                  {sitio.lugar && <small>{sitio.lugar}</small>}
                </span>
                <button type="button" className="secundario" onClick={() => empezarAColocar(sitio)}>
                  Colocar<span className="solo-lector"> {sitio.titulo}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {listo && sitios.length === 0 && (
        <p className="suave">Apunta planes o un alojamiento con su lugar y saldrán en el mapa.</p>
      )}
    </>
  )
}

export default Mapa
