import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Avatar from '../avatar/Avatar.jsx'
import Retrato from '../avatar/Retrato.jsx'
import { completar } from '../avatar/piezas.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { borrarBajo } from '../conexion/guardado.js'
import { deMas, gastosConSuParte, porCabeza, reservasQueCambian } from '../viajes/baja.js'
import { enEuros } from '../viajes/dinero.js'
import { diaCorto, plazo } from '../viajes/fechas.js'
import { quienEs } from '../viajes/personas.js'
import { TRANSPORTES } from '../viajes/transportes.js'
import { useDatos } from '../viajes/useDatos.js'
import { useEnvio } from '../viajes/useEnvio.js'

const ESTADO = { soyYo: 'yo', dentro: 'dentro', fuera: 'fuera' }
const estadoDe = (viaje, persona, usuaria) => {
  if (persona.id === usuaria.id) return ESTADO.soyYo
  return viaje.participantes.includes(persona) ? ESTADO.dentro : ESTADO.fuera
}
const DICE = { yo: '¿De verdad me lo voy a perder?', dentro: 'Es que justo ese finde…', fuera: 'Pasadlo bien. Pero no mucho.' }
const cuanto = ({ menos, mas }) => (menos === mas ? enEuros(mas) : `entre ${enEuros(menos)} y ${enEuros(mas)}`)

function Escena({ persona, estado }) {
  const titulo = {
    yo: 'Si te bajas del viaje',
    dentro: `Si ${persona.nombre} se baja`,
    fuera: `${persona.nombre} ya no va`,
  }[estado]
  return (
    <div className="baja-escena">
      <Avatar avatar={{ ...completar(persona.avatar), cejas: 'altas', boca: 'triste' }} alto={112} />
      <div>
        <h2>{titulo}</h2>
        <p>{DICE[estado]}</p>
      </div>
    </div>
  )
}

function Reservas({ reservas, viaje, persona, soyYo }) {
  const texto = ({ plazo: como, cancelar_hasta: hasta }) =>
    ({
      'a-tiempo': `Aún se cancela gratis: ${hasta && plazo(hasta)}`,
      tarde: `Gratis se podía hasta el ${hasta && diaCorto(hasta)}`,
      'sin-fecha': 'No sabemos si se puede cancelar',
    })[como]
  return (
    <section className="tarjeta baja-bloque" aria-labelledby="baja-reservas">
      <h2 id="baja-reservas">Reservas</h2>
      <ul>
        {reservas.map((reserva) => {
          const suya = reserva.reservado_por === persona.id
          const reservo = quienEs(viaje, reserva.reservado_por)
          return (
            <li key={reserva.id} data-plazo={reserva.plazo}>
              <span className="loseta-icono">
                <Icono nombre={TRANSPORTES[reserva.tipo]?.icono ?? 'cama'} />
              </span>
              <span>
                <strong>{reserva.nombre}</strong>
                {texto(reserva)}
                {suya ? (
                  <small className="ojo">
                    {soyYo ? 'La reservaste tú: solo tú puedes cambiarla' : `La reservó ${persona.nombre}: solo puede cambiarla esa cuenta`}
                  </small>
                ) : (
                  reservo && <small>Reservó {reservo.nombre}</small>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      <Link className="boton secundario" to={`/viajes/${viaje.id}/reservas`}>
        <Icono nombre="billete" />
        Ir a las reservas
      </Link>
    </section>
  )
}

// Antes de irse se ve cuánto sería; después, el resto elige con qué se queda.
function Dinero({ viaje, persona, estado, gastos, saldo, cabezas, onAsumido }) {
  const { pedir } = useAuth()
  const suyos = gastosConSuParte(gastos, persona)
  const repartibles = suyos.filter(({ resto }) => resto.length > 0)
  const [quitados, setQuitados] = useState([])
  const elegidos = repartibles.filter(({ id }) => !quitados.includes(id))
  const fuera = estado === ESTADO.fuera
  const { enviando, error, enviar } = useEnvio(async () => {
    await pedir(`/viajes/${viaje.id}/bajas/${persona.id}/asumir`, { method: 'POST', body: { gastos: elegidos.map(({ id }) => id) } })
    onAsumido()
  })
  const total = suyos.reduce((suma, { parte }) => suma + parte, 0)
  const soyYo = estado === ESTADO.soyYo
  if (suyos.length === 0 && saldo === 0 && cabezas.length === 0) return null

  return (
    <section className="tarjeta baja-bloque" aria-labelledby="baja-dinero">
      <h2 id="baja-dinero">Dinero</h2>
      {saldo !== 0 && (
        <p className="baja-saldo" data-debe={saldo < 0}>
          <span>{soyYo ? (saldo < 0 ? 'Debes' : 'Te deben') : saldo < 0 ? `${persona.nombre} debe` : `A ${persona.nombre} le deben`}</span>
          <strong>{enEuros(Math.abs(saldo))}</strong>
        </p>
      )}
      {suyos.length > 0 && (
        <p>
          {soyYo ? 'Tu parte' : 'Su parte'} de lo que ya está apuntado: <strong>{enEuros(total)}</strong>.{' '}
          {!fuera && (soyYo ? 'Irte no la borra.' : 'Irse no la borra.')}
        </p>
      )}
      {repartibles.length > 0 && !fuera && (
        <p className="baja-reparto">
          <Icono nombre="grupo" />
          <span>
            Si el resto se queda con {soyYo ? 'tu' : 'su'} parte, cada persona pone <strong>{cuanto(deMas(repartibles))} más</strong>.
            {soyYo ? ' Lo decide el grupo cuando te vayas.' : ''}
          </span>
        </p>
      )}
      {repartibles.length > 0 && fuera && (
        <form onSubmit={enviar} className="baja-asumir">
          <fieldset disabled={enviando}>
            <legend>¿Qué os repartís entre el resto?</legend>
            {repartibles.map(({ id, concepto, parte }) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={!quitados.includes(id)}
                  onChange={(event) => setQuitados(event.target.checked ? quitados.filter((otro) => otro !== id) : [...quitados, id])}
                />
                <span>{concepto}</span>
                <strong>{enEuros(parte)}</strong>
              </label>
            ))}
          </fieldset>
          <p role="status">
            {elegidos.length > 0 ? (
              <>
                Cada persona pone <strong>{cuanto(deMas(elegidos))} más</strong>. Lo que no marques, lo sigue pagando {persona.nombre}.
              </>
            ) : (
              `${persona.nombre} sigue pagando su parte de todo.`
            )}
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button disabled={enviando || elegidos.length === 0}>{enviando ? 'Repartiendo…' : 'Nos lo repartimos'}</button>
        </form>
      )}
      {cabezas.map(({ id, nombre, antes, ahora }) => (
        <p key={id} className="baja-reparto">
          <Icono nombre="cama" />
          <span>
            {nombre} pasa de {enEuros(antes)} a <strong>{enEuros(ahora)}</strong> por persona. No está en los gastos.
          </span>
        </p>
      ))}
    </section>
  )
}

function Cosas({ cosas, soyYo }) {
  return (
    <section className="tarjeta baja-bloque" aria-labelledby="baja-cosas">
      <h2 id="baja-cosas">{soyYo ? 'De esto te encargabas tú' : 'De esto se encarga'}</h2>
      <ul className="baja-cosas">
        {cosas.map(({ id, texto }) => (
          <li key={id}>{texto}</li>
        ))}
      </ul>
      <p className="suave">Se queda en la lista, sin nadie que se encargue.</p>
    </section>
  )
}

function Consecuencias({ viaje, persona, onCambio }) {
  const { pedir, usuaria } = useAuth()
  const navigate = useNavigate()
  const base = `/viajes/${viaje.id}`
  const alojamientos = useDatos(`${base}/alojamientos`)
  const transportes = useDatos(`${base}/transportes`)
  const gastos = useDatos(`${base}/gastos`)
  const tareas = useDatos(`${base}/tareas`)
  const equipaje = useDatos(`${base}/equipaje`)
  const soyYo = persona.id === usuaria.id
  const estado = estadoDe(viaje, persona, usuaria)
  const { enviando, error, enviar } = useEnvio(async () => {
    await pedir(`${base}/participantes/${persona.id}`, { method: 'DELETE' })
    if (!soyYo) return onCambio()
    await borrarBajo(base)
    navigate('/', { replace: true, state: { hecho: `Te has bajado de «${viaje.nombre}».` } })
  })

  const todo = [alojamientos, transportes, gastos, tareas, equipaje]
  if (todo.some(({ datos }) => !datos)) {
    return <EstadoCarga error={todo.find((d) => d.error && !d.datos)?.error} onReintentar={() => todo.forEach((d) => d.recargar())} />
  }

  const reservas = reservasQueCambian({
    viaje,
    persona,
    alojamientos: alojamientos.datos.alojamientos,
    transportes: transportes.datos.transportes,
  })
  const cabezas =
    estado === ESTADO.fuera ? [] : porCabeza({ viaje, gastos: gastos.datos.gastos, alojamientos: alojamientos.datos.alojamientos })
  const saldo = gastos.datos.saldos[persona.id] ?? 0
  const conParte = gastosConSuParte(gastos.datos.gastos, persona).length > 0
  const cosas = [...tareas.datos.tareas, ...equipaje.datos.equipaje].filter((c) => c.responsable === persona.id && !c.hecho)
  const nada = reservas.length === 0 && cabezas.length === 0 && saldo === 0 && !conParte && cosas.length === 0
  const organiza = viaje.participantes.find(({ rol }) => rol === 'creadora')
  const mando = viaje.rol === 'creadora'

  return (
    <>
      {reservas.length > 0 && <Reservas reservas={reservas} viaje={viaje} persona={persona} soyYo={soyYo} />}
      <Dinero
        viaje={viaje}
        persona={persona}
        estado={estado}
        gastos={gastos.datos.gastos}
        saldo={saldo}
        cabezas={cabezas}
        onAsumido={gastos.recargar}
      />
      {cosas.length > 0 && <Cosas cosas={cosas} soyYo={soyYo} />}
      {nada && (
        <Vacio icono="hecho">
          {estado === ESTADO.fuera ? 'No queda nada pendiente.' : 'No cambia nada más: ni reservas, ni dinero, ni tareas.'}
        </Vacio>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {soyYo && (
        <BotonConfirmar
          pregunta={`Dejarás de ver el viaje, y se borrarán tus billetes y tus documentos privados. Para volver harán falta el código o el enlace.${
            mando ? ' Pasará a organizarlo quien lleve más tiempo.' : ''
          }`}
          confirmar="Sí, me bajo"
          disabled={enviando}
          onConfirmar={enviar}
        >
          Bajarme del viaje
        </BotonConfirmar>
      )}
      {estado === ESTADO.dentro && mando && (
        <BotonConfirmar
          pregunta={`${persona.nombre} dejará de ver el viaje. El código de invitación cambiará, así que el enlace que hayas mandado ya no servirá.`}
          confirmar={`Sí, quitar a ${persona.nombre}`}
          disabled={enviando}
          onConfirmar={enviar}
        >
          Quitar a {persona.nombre} del viaje
        </BotonConfirmar>
      )}
      {estado === ESTADO.dentro && !mando && (
        <p className="suave">
          Esto es solo para ver qué pasaría. Bajarse lo hace {persona.nombre} desde su móvil
          {organiza && organiza.id !== persona.id && `, o ${organiza.nombre}, que organiza el viaje`}.
        </p>
      )}
    </>
  )
}

function Baja({ viaje, onCambio }) {
  const { usuaria } = useAuth()
  const navigate = useNavigate()
  const { personaId } = useParams()
  const persona = quienEs(viaje, personaId ?? usuaria.id)
  const gente = [...viaje.participantes, ...viaje.bajas]
  const fuera = persona && !viaje.participantes.includes(persona)

  if (viaje.participantes.length < 2 && viaje.bajas.length === 0) {
    return <Vacio icono="grupo">En este viaje solo estás tú. Si ya no lo quieres, bórralo desde Grupo.</Vacio>
  }
  return (
    <>
      <fieldset className="quien-juega">
        <legend>¿Quién se baja?</legend>
        {gente.map((otra) => (
          <label key={otra.id}>
            <input
              type="radio"
              name="quien-se-baja"
              checked={otra === persona}
              onChange={() => navigate(`/viajes/${viaje.id}/baja/${otra.id}`, { replace: true })}
            />
            <Retrato persona={otra} vista="cara" alto={50} />
            <span>{otra.id === usuaria.id ? 'Yo' : otra.nombre}</span>
            {viaje.bajas.includes(otra) && <small>Ya no va</small>}
          </label>
        ))}
      </fieldset>
      {persona ? (
        <>
          <Escena persona={persona} estado={estadoDe(viaje, persona, usuaria)} />
          {viaje.participantes.length > 1 || fuera ? (
            <Consecuencias key={`${persona.id}-${fuera}`} viaje={viaje} persona={persona} onCambio={onCambio} />
          ) : (
            <Vacio icono="grupo">Solo quedas tú. Si ya no quieres el viaje, bórralo desde Grupo.</Vacio>
          )}
        </>
      ) : (
        <Vacio icono="grupo">Esa persona no está en el viaje.</Vacio>
      )}
    </>
  )
}

function BajaPage() {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  return (
    <section className="baja">
      <Cabecera titulo="¿Alguien se cae?" volver={`/viajes/${viajeId}/grupo`} a="Volver al grupo" />
      {datos ? <Baja viaje={{ bajas: [], ...datos.viaje }} onCambio={recargar} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default BajaPage
