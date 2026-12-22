import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import { PARTES, avatarAlAzar, completar } from '../avatar/piezas.js'

// Grupo de opciones con radios nativos: funciona con teclado y lector de pantalla.
function Opciones({ titulo, grupo, elegida, onElegir, clase, children }) {
  return (
    <fieldset className={clase}>
      <legend>{titulo}</legend>
      {grupo.opciones.map((opcion) => (
        <label key={opcion.id} title={opcion.nombre}>
          <input
            type="radio"
            name={grupo.clave}
            value={opcion.id}
            checked={elegida === opcion.id}
            onChange={() => onElegir(grupo.clave, opcion.id)}
          />
          {children(opcion)}
        </label>
      ))}
    </fieldset>
  )
}

function PersonajePage() {
  const { usuaria, guardarAvatar } = useAuth()
  const navigate = useNavigate()
  // Quien se registra desde una invitación sigue luego hacia el viaje.
  const destino = useLocation().state?.desde ?? '/'
  const [avatar, setAvatar] = useState(() => completar(usuaria.avatar))
  const [parte, setParte] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const { titulo, piezas, colores } = PARTES[parte]
  const conColor = colores && !(piezas && avatar[piezas.clave] === colores.sin)
  // Para elegir peinado, las miniaturas van sin sombrero: si no, parecen todas iguales.
  const base = piezas?.clave === 'pelo' ? { ...avatar, cabeza: 'nada' } : avatar
  const elegir = (clave, id) => setAvatar((anterior) => ({ ...anterior, [clave]: id }))

  async function handleGuardar() {
    setError('')
    setGuardando(true)
    try {
      await guardarAvatar(avatar)
      navigate(destino)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <section className="personaje">
      <header className="cabecera">
        <h1>Tu personaje</h1>
        <button type="button" className="secundario" onClick={() => navigate(destino)}>
          {usuaria.avatar ? 'Cancelar' : 'Ahora no'}
        </button>
      </header>

      <div className="personaje-muestra">
        <Avatar avatar={avatar} alto={224} parpadea />
      </div>

      <div className="personaje-partes" role="group" aria-label="Partes del personaje">
        {PARTES.map((p, i) => (
          <button
            key={p.titulo}
            type="button"
            className="secundario"
            aria-pressed={i === parte}
            onClick={() => setParte(i)}
          >
            {p.titulo}
          </button>
        ))}
      </div>

      {conColor && (
        <Opciones
          titulo={piezas ? 'Color' : titulo}
          grupo={colores}
          elegida={avatar[colores.clave]}
          onElegir={elegir}
          clase="personaje-colores"
        >
          {(opcion) => (
            <span className="muestra-color" style={{ background: opcion.color }}>
              <span className="solo-lector">{opcion.nombre}</span>
            </span>
          )}
        </Opciones>
      )}
      {piezas && (
        <Opciones
          titulo={titulo}
          grupo={piezas}
          elegida={avatar[piezas.clave]}
          onElegir={elegir}
          clase="personaje-piezas"
        >
          {(opcion) => (
            <span className="muestra-pieza">
              <Avatar avatar={{ ...base, [piezas.clave]: opcion.id }} alto={112} />
              {opcion.nombre}
            </span>
          )}
        </Opciones>
      )}

      <div className="personaje-pie">
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="button" className="secundario" onClick={() => setAvatar(avatarAlAzar())}>
          Al azar
        </button>
        <button type="button" disabled={guardando} onClick={handleGuardar}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </section>
  )
}

export default PersonajePage
