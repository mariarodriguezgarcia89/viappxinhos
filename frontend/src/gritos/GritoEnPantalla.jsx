import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Avatar from '../avatar/Avatar.jsx'
import { completar } from '../avatar/piezas.js'
import Icono from '../components/Icono.jsx'
import { esLargo } from './frases.js'
import { callar, hablar, hayVoz } from './robot.js'

const PASEO = 1600 // lo mismo que dura .grito-quien en index.css
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms))

// El personaje entra andando, suelta la frase con voz de robot y se va. Si el navegador no deja que
// suene sin tocar antes la pantalla, se queda esperando con un botón para oírlo.
// 'onFin' se llama cuando ha salido; 'onCerrar', si se quita antes.
function GritoEnPantalla({ grito, onFin, onCerrar }) {
  const { texto, autora } = grito
  const [fase, setFase] = useState('entra') // entra, habla, espera, sale
  const [bocaAbierta, setBocaAbierta] = useState(false)
  const dialogo = useRef(null)
  const sigue = useRef(false)

  const soltar = useCallback(
    async (tocado) => {
      setFase('habla')
      const suena = await hablar(texto, autora.id)
      if (!sigue.current) return
      if (!suena && !tocado && hayVoz) return setFase('espera')
      await esperar(suena ? 900 : 3500) // sin voz, tiempo para leerlo
      if (!sigue.current) return
      setFase('sale')
      await esperar(PASEO)
      if (sigue.current) onFin()
    },
    [texto, autora.id, onFin],
  )

  useEffect(() => {
    sigue.current = true
    if (!dialogo.current.open) dialogo.current.showModal()
    const reloj = setTimeout(() => soltar(false), PASEO)
    return () => {
      sigue.current = false
      clearTimeout(reloj)
      callar()
    }
  }, [soltar])

  useEffect(() => {
    if (fase !== 'habla') return
    const reloj = setInterval(() => setBocaAbierta((abierta) => !abierta), 130)
    return () => clearInterval(reloj)
  }, [fase])

  const avatar = useMemo(() => completar(autora.avatar), [autora.avatar])
  const cambios = [autora.estado, fase === 'habla' && bocaAbierta && 'grito'].filter(Boolean)
  const [alto] = useState(() => (window.innerHeight >= 700 ? 488 : 244))
  const parado = fase === 'habla' || fase === 'espera'

  return (
    <dialog
      ref={dialogo}
      className={`grito grito-${fase}`}
      aria-label={`${autora.nombre} pega un grito`}
      onCancel={(event) => {
        event.preventDefault()
        onCerrar()
      }}
    >
      <button type="button" className="secundario solo-icono grito-cerrar" aria-label="Cerrar" onClick={onCerrar}>
        <Icono nombre="cerrar" />
      </button>
      {parado && (
        <div className={`grito-bocadillo ${esLargo(texto) ? 'texto-largo' : ''}`}>
          <small>
            {autora.nombre}
            {grito.viaje && ` · ${grito.viaje}`}
          </small>
          <p>{texto}</p>
          {fase === 'espera' && (
            <button type="button" onClick={() => soltar(true)}>
              <Icono nombre="megafono" />
              Escuchar
            </button>
          )}
        </div>
      )}
      <div className="grito-quien">
        <Avatar avatar={avatar} cambios={cambios} vista="cuerpo" alto={alto} anda={!parado} />
      </div>
    </dialog>
  )
}

export default GritoEnPantalla
