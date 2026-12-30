import Icono from './Icono.jsx'

// Lo que se ve donde todavía no hay nada.
function Vacio({ icono, children }) {
  return (
    <div className="vacio">
      <Icono nombre={icono} tam={36} />
      <p>{children}</p>
    </div>
  )
}

export default Vacio
