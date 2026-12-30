import Avatar from './Avatar.jsx'

// El personaje de alguien o, si todavía no se lo ha hecho, su inicial.
function Retrato({ persona, ...opciones }) {
  if (persona.avatar) return <Avatar avatar={persona.avatar} {...opciones} />
  return (
    <span className="sin-avatar" aria-hidden="true">
      {[...persona.nombre][0].toUpperCase()}
    </span>
  )
}

export default Retrato
