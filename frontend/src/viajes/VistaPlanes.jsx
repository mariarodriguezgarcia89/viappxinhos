import { useEffect, useRef, useState } from 'react'
import Icono from '../components/Icono.jsx'

const OPCIONES = { dias: 'Por días', completo: 'Viaje completo' }

// «Planes» se despliega para elegir cómo verlos; desde el mapa, vuelve a ellos.
function VistaPlanes({ planes, enMapa, ver }) {
  const [abierto, setAbierto] = useState(false)
  const menu = useRef(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = ({ target }) => !menu.current.contains(target) && setAbierto(false)
    const escape = ({ key }) => key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [abierto])

  return (
    <div className="filtro vista-planes" role="group" aria-label="Cómo se ve el itinerario">
      <div ref={menu}>
        <button
          type="button"
          aria-pressed={!enMapa}
          aria-expanded={abierto}
          onClick={() => (enMapa ? ver(planes) : setAbierto(!abierto))}
        >
          <Icono nombre="calendario" />
          <span>
            Planes
            <small>{OPCIONES[planes]}</small>
          </span>
          <Icono nombre="adelante" />
        </button>
        {abierto && (
          <div className="vista-opciones" role="group" aria-label="Ver los planes">
            {Object.entries(OPCIONES).map(([id, nombre]) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === planes}
                onClick={() => {
                  ver(id)
                  setAbierto(false)
                }}
              >
                {nombre}
                {id === planes && <Icono nombre="hecho" />}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-pressed={enMapa}
        onClick={() => {
          ver('mapa')
          setAbierto(false)
        }}
      >
        <Icono nombre="pin" />
        Mapa
      </button>
    </div>
  )
}

export default VistaPlanes
