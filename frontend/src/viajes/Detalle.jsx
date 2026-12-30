import Icono from '../components/Icono.jsx'

// Una línea con su icono dentro de <dl className="detalles">. Sin contenido no sale.
function Detalle({ icono, nombre, children }) {
  if (!children) return null
  return (
    <div>
      <dt>
        <Icono nombre={icono} />
        <span className="solo-lector">{nombre}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

export default Detalle
