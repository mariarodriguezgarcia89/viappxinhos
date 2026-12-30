import Lista from './Lista.jsx'

const VACIO = { icono: 'hecho', texto: 'Comprar entradas, llamar al hotel… Apúntalo y decid quién se encarga.' }

function Tareas({ viaje }) {
  return (
    <section className="apartado" aria-labelledby="tareas-titulo">
      <h2 id="tareas-titulo">Tareas</h2>
      <Lista viaje={viaje} clave="tareas" etiqueta="Qué hay que hacer" vacio={VACIO} />
    </section>
  )
}

export default Tareas
