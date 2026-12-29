import Lista from './Lista.jsx'

const VACIO = { icono: 'maleta', texto: 'La lista está vacía. La ve y la edita todo el grupo.' }

function Equipaje({ viaje }) {
  return (
    <section className="apartado" aria-label="Equipaje">
      <Lista viaje={viaje} clave="equipaje" etiqueta="Qué hay que llevar" vacio={VACIO} />
    </section>
  )
}

export default Equipaje
