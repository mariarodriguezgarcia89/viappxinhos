import { useEffect, useRef, useState } from 'react'
import Icono from '../components/Icono.jsx'
import { useImagen } from './useImagen.js'

// Miniatura que se pide cuando está a punto de verse.
function Mini({ ruta, alt = '' }) {
  const hueco = useRef(null)
  const [cerca, setCerca] = useState(false)
  useEffect(() => {
    const vigia = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && setCerca(true), {
      rootMargin: '400px',
    })
    vigia.observe(hueco.current)
    return () => vigia.disconnect()
  }, [])
  const { url, error } = useImagen(cerca ? ruta : null)
  return (
    <span className="mini" ref={hueco}>
      {url && <img src={url} alt={alt} />}
      {error && <Icono nombre="camara" />}
    </span>
  )
}

export default Mini
