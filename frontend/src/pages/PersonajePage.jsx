import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import { AVATAR_INICIAL, PARTES, avatarAlAzar, completar } from '../avatar/piezas.js'

// Grupo de opciones con radios nativos: funciona con teclado y lector de pantalla.
function Opciones({ grupo, elegida, onElegir, clase, children }) {
  return (
    <fieldset className={clase}>
      <legend>{grupo.titulo}</legend>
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

const ALTO_MINIATURA = { cara: 100, retrato: 112, cuerpo: 122 }

// Solo se dibuja cuando está a punto de verse: hay partes con más de veinte.
const Miniatura = memo(function Miniatura({ base, cambio, clave, id, vista }) {
  const hueco = useRef(null)
  const [aLaVista, setALaVista] = useState(false)
  useEffect(() => {
    const vigia = new IntersectionObserver(([entrada]) => setALaVista(entrada.isIntersecting), { rootMargin: '150px' })
    vigia.observe(hueco.current)
    return () => vigia.disconnect()
  }, [])
  const avatar = useMemo(() => ({ ...base, ...cambio, [clave]: id }), [base, cambio, clave, id])
  return (
    <span ref={hueco} className="miniatura" style={{ height: ALTO_MINIATURA[vista] }}>
      {aLaVista && <Avatar avatar={avatar} vista={vista} alto={ALTO_MINIATURA[vista]} />}
    </span>
  )
})

// Sin nada que tape lo que se está eligiendo: si no, las miniaturas parecen todas iguales.
const DESTAPAR = {
  pelo: { cabeza: 'nada' },
  mechas: { cabeza: 'nada' },
  ojos: { gafas: 'ninguna' },
  cejas: { gafas: 'ninguna', cabeza: 'nada' },
  boca: { barba: 'ninguna' },
  cara: { barba: 'ninguna' },
  pendientes: { cabeza: 'nada' },
  ropa: { equipaje: 'nada' },
  estampa: { equipaje: 'nada' },
}

// Al crear la cuenta, si alguien del grupo ya le había hecho el personaje.
function YaHecho({ avatar, nombre, onQuedarmelo, onNuevo }) {
  return (
    <section className="personaje ya-hecho">
      <h1>¡Anda, {nombre}, si eres tú!</h1>
      <div className="personaje-muestra">
        <Paisaje />
        <Avatar avatar={avatar} vista="cuerpo" alto={244} parpadea />
      </div>
      <p>Te han dejado hecho tu personaje. Podrás cambiarlo cuando quieras.</p>
      <button type="button" onClick={onQuedarmelo}>
        <Icono nombre="hecho" />
        Me lo quedo
      </button>
      <button type="button" className="secundario" onClick={onNuevo}>
        <Icono nombre="lapiz" />
        Crear uno nuevo
      </button>
    </section>
  )
}

function PersonajePage() {
  const { usuaria, guardarAvatar } = useAuth()
  const navigate = useNavigate()
  // Quien se registra desde una invitación sigue luego hacia el viaje.
  const { state } = useLocation()
  const destino = state?.desde ?? '/'
  const [eligiendo, setEligiendo] = useState(Boolean(state?.recien && usuaria.avatar))
  const [avatar, setAvatar] = useState(() => completar(usuaria.avatar))
  const [parte, setParte] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [anda, setAnda] = useState(false)
  // Las miniaturas pueden ir un poco por detrás: lo elegido se ve al momento en el personaje.
  const paraMiniaturas = useDeferredValue(avatar)

  const { titulo, grupos } = PARTES[parte]
  // Los rasgos se eligen con el personaje de cerca, pero para andar hace falta entero.
  const deCerca = ['Cara', 'Ojos', 'Barba', 'Gafas', 'Pelo'].includes(titulo) && !anda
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

  if (eligiendo) {
    return (
      <YaHecho
        avatar={usuaria.avatar}
        nombre={usuaria.nombre}
        onQuedarmelo={() => navigate(destino)}
        onNuevo={() => {
          setAvatar(AVATAR_INICIAL)
          setEligiendo(false)
        }}
      />
    )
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
        <Paisaje />
        <div className={anda ? 'paseo' : undefined}>
          <Avatar avatar={avatar} vista={deCerca ? 'retrato' : 'cuerpo'} alto={deCerca ? 224 : 244} parpadea anda={anda} />
        </div>
        <button type="button" className="secundario" aria-pressed={anda} onClick={() => setAnda(!anda)}>
          {anda ? 'Parar' : 'Que ande'}
        </button>
      </div>

      <div className="personaje-partes" role="group" aria-label="Partes del personaje">
        {PARTES.map((p, i) => (
          <button
            key={p.titulo}
            type="button"
            className="secundario"
            aria-pressed={i === parte}
            onClick={(e) => {
              setParte(i)
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
            }}
          >
            {p.titulo}
          </button>
        ))}
      </div>

      {grupos
        .filter(({ si }) => !si || si(avatar))
        .map((grupo) => (
          <Opciones
            key={grupo.clave}
            grupo={grupo}
            elegida={avatar[grupo.clave]}
            onElegir={elegir}
            clase={grupo.vista ? 'personaje-piezas' : 'personaje-colores'}
          >
            {(opcion) =>
              grupo.vista ? (
                <span className="muestra-pieza">
                  <Miniatura
                    base={paraMiniaturas}
                    cambio={DESTAPAR[grupo.clave]}
                    clave={grupo.clave}
                    id={opcion.id}
                    vista={grupo.vista}
                  />
                  {opcion.nombre}
                </span>
              ) : (
                <span className="muestra-color" style={{ background: opcion.color }}>
                  <span className="solo-lector">{opcion.nombre}</span>
                </span>
              )
            }
          </Opciones>
        ))}

      <div className="personaje-pie">
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="button" className="secundario" onClick={() => setAvatar(avatarAlAzar())}>
          <Icono nombre="dado" />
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
