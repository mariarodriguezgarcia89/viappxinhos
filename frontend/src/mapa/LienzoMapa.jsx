import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import Icono from '../components/Icono.jsx'
import { TRAZOS } from '../dibujo/trazos.js'

const LAMINAS = import.meta.env.VITE_MAPA_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const AUTORIA = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'

function pin({ tipo, icono, cuantos }, elegido) {
  const caja = document.createElement('span')
  caja.className = 'pin-mapa'
  caja.dataset.tipo = tipo
  caja.dataset.elegido = elegido
  caja.innerHTML = `<svg viewBox="0 0 12 12" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true"><path d="${TRAZOS[icono]}" fill="currentColor"/></svg>`
  if (cuantos > 1) {
    const numero = document.createElement('b')
    numero.textContent = cuantos
    caja.append(numero)
  }
  return L.divIcon({ html: caja, className: '', iconSize: [40, 48], iconAnchor: [20, 48] })
}

// 'pines': [{ clave, lat, lng, tipo, icono, titulo, cuantos, lejos }]. 'centro' es para cuando no hay ninguno.
// 'yo' es dónde está quien mira ({ lat, lng, precision }) y 'centrarme' cambia cada vez que lo pide.
// Con 'colocando' sale una mira en el centro: se mueve el mapa por debajo y se confirma.
function LienzoMapa({ pines, elegido, onElegir, centro, yo, centrarme, colocando, onColocar, onCancelar }) {
  const caja = useRef(null)
  const mapa = useRef(null)

  useEffect(() => {
    const nuevo = L.map(caja.current, { zoomControl: false, maxZoom: 19 }).setView([40, -4], 4)
    L.control.zoom({ zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(nuevo)
    nuevo.attributionControl.setPrefix(false)
    L.tileLayer(LAMINAS, { maxZoom: 19, attribution: AUTORIA }).addTo(nuevo)
    mapa.current = nuevo
    return () => {
      nuevo.remove()
      mapa.current = null
    }
  }, [])

  useEffect(() => {
    const capa = L.layerGroup(
      pines.map((sitio) =>
        L.marker([sitio.lat, sitio.lng], {
          icon: pin(sitio, sitio.clave === elegido),
          title: sitio.titulo,
          alt: sitio.titulo,
          zIndexOffset: sitio.clave === elegido ? 1000 : 0,
        }).on('click', () => onElegir(sitio.clave)),
      ),
    ).addTo(mapa.current)
    return () => capa.remove()
  }, [pines, elegido, onElegir])

  // Se encuadra al cambiar los sitios, no al tocar uno. El viaje de ida puede salir de muy lejos: solo
  // cuenta si no hay otra cosa.
  const cercanos = pines.filter(({ lejos }) => !lejos)
  const encuadre = JSON.stringify((cercanos.length > 0 ? cercanos : pines).map(({ lat, lng }) => [lat, lng]))
  const inicio = centro && JSON.stringify([centro.lat, centro.lng])
  useEffect(() => {
    const puntos = JSON.parse(encuadre)
    if (puntos.length > 0) {
      mapa.current.fitBounds(puntos, { paddingTopLeft: [30, 60], paddingBottomRight: [30, 25], maxZoom: 16 })
    } else if (inicio) mapa.current.setView(JSON.parse(inicio), 13)
  }, [encuadre, inicio])

  useEffect(() => {
    if (!yo) return
    const punto = [yo.lat, yo.lng]
    const capa = L.layerGroup([
      L.circle(punto, { radius: yo.precision, className: 'yo-precision', interactive: false }),
      L.marker(punto, {
        icon: L.divIcon({ className: 'yo-mapa', iconSize: [22, 22] }),
        interactive: false,
        keyboard: false,
        alt: 'Estás aquí',
        zIndexOffset: 500,
      }),
    ]).addTo(mapa.current)
    return () => capa.remove()
  }, [yo])

  // Se centra al pedirlo y no con cada paso: así se puede mirar otra zona mientras se anda.
  const centrado = useRef(0)
  useEffect(() => {
    if (!yo || centrado.current === centrarme) return
    centrado.current = centrarme
    mapa.current.setView([yo.lat, yo.lng], Math.max(mapa.current.getZoom(), 15))
  }, [yo, centrarme])

  return (
    <div className="mapa">
      <div ref={caja} className="mapa-lienzo" role="region" aria-label="Mapa del viaje" />
      {colocando && (
        <>
          <span className="mira" aria-hidden="true">
            <Icono nombre="pin" tam={48} />
          </span>
          <div className="colocar">
            <p role="status">
              Mueve el mapa hasta que la punta quede en <strong>{colocando}</strong>
            </p>
            <div className="botones">
              <button type="button" className="secundario" onClick={onCancelar}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const { lat, lng } = mapa.current.getCenter().wrap()
                  onColocar({ lat, lng })
                }}
              >
                Poner aquí
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default LienzoMapa
