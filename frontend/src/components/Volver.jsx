import { Link, useNavigate } from 'react-router'
import { vieneDe } from '../recorrido.js'
import Icono from './Icono.jsx'

// La flecha de volver. Si se ha llegado desde esa pantalla, se vuelve justo a donde se estaba.
function Volver({ a, etiqueta }) {
  const navigate = useNavigate()
  function volver(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !vieneDe(a)) return
    event.preventDefault()
    navigate(-1)
  }
  return (
    <Link className="boton secundario solo-icono" to={a} aria-label={etiqueta} onClick={volver}>
      <Icono nombre="atras" />
    </Link>
  )
}

export default Volver
