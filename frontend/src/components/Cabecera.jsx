import Volver from './Volver.jsx'

// Título de una pantalla con su botón de volver.
function Cabecera({ titulo, volver = '/', a = 'Volver a mis viajes' }) {
  return (
    <header className="cabecera-pagina">
      <Volver a={volver} etiqueta={a} />
      <h1>{titulo}</h1>
    </header>
  )
}

export default Cabecera
