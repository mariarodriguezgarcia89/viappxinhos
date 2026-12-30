import { useEffect, useRef } from 'react'
import { diaCorto, partesDelDia } from './fechas.js'

// Los días del viaje en una tira, para saltar al que se quiera. El punto dice que hay algo apuntado.
function TiraDias({ dias, elegido, hoy, conPlanes, onElegir }) {
  const tira = useRef(null)
  useEffect(() => {
    const boton = tira.current.querySelector('[aria-current]')
    tira.current.scrollTo({ left: boton ? boton.offsetLeft - (tira.current.clientWidth - boton.offsetWidth) / 2 : 0 })
  }, [elegido])
  return (
    <nav ref={tira} className="tira-dias" aria-label="Días del viaje">
      {dias.map((dia) => {
        const { weekday, day } = partesDelDia(dia)
        return (
          <button
            key={dia}
            type="button"
            aria-current={dia === elegido ? 'date' : undefined}
            aria-label={`${diaCorto(dia)}${conPlanes.has(dia) ? ', con planes' : ''}`}
            data-planes={conPlanes.has(dia) || undefined}
            onClick={() => onElegir(dia)}
          >
            <small>{dia === hoy ? 'Hoy' : weekday.slice(0, 3)}</small>
            {day}
          </button>
        )
      })}
    </nav>
  )
}

export default TiraDias
