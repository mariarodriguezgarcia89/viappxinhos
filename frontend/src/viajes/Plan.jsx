import { useState } from 'react'
import { Link } from 'react-router'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import Icono from '../components/Icono.jsx'
import Foto from '../fotos/Foto.jsx'
import { ICONO_TIPO, TIPOS } from './tipos.js'
import { TRANSPORTES, comoLlegar } from './transportes.js'
import { useEnvio } from './useEnvio.js'

// Resumen de un transporte en su día. Se cambia desde Reservas.
export function Trayecto({ transporte, viajeId }) {
  const { icono, nombre } = TRANSPORTES[transporte.tipo]
  return (
    <Link className="tarjeta trayecto-dia" to={`/viajes/${viajeId}/reservas`}>
      <span className="loseta-icono">
        <Icono nombre={icono} />
      </span>
      <span>
        <small>
          {transporte.hora_salida && <strong>{transporte.hora_salida} · </strong>}
          {transporte.compania ?? nombre}
        </small>
        {transporte.origen} → {transporte.destino}
      </span>
      <Icono nombre="adelante" />
    </Link>
  )
}

// De entrada solo la hora y el nombre, para que un día con muchos planes se vea de un vistazo.
// Al tocarla se abre lo demás.
export function Actividad({ actividad, viaje, onEditar, onBorrar }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  const [abierta, setAbierta] = useState(false)
  const { titulo, tipo, hora, lugar, nota, enlace, foto } = actividad
  return (
    <article className="tarjeta actividad" data-tipo={tipo}>
      <h3>
        <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
          <span className="loseta-icono">
            <Icono nombre={ICONO_TIPO[tipo]} />
          </span>
          <span className="actividad-nombre">
            <small>
              {hora && <strong>{hora} · </strong>}
              {TIPOS[tipo]}
            </small>
            {titulo}
          </span>
          {foto && !abierta && (
            <span className="actividad-mini">
              <Foto foto={foto} viajeId={viaje.id} conCredito={false} />
            </span>
          )}
        </button>
      </h3>
      {abierta && (
        <div className="actividad-detalle">
          {foto && (
            <div className="tarjeta-foto">
              <Foto foto={foto} viajeId={viaje.id} />
            </div>
          )}
          {lugar && (
            <a className="dato" href={comoLlegar(lugar, viaje.destino)} target="_blank" rel="noopener noreferrer">
              <Icono nombre="pin" />
              <span>
                {lugar} <strong>Cómo llegar</strong>
              </span>
            </a>
          )}
          {nota && <p className="nota suave">{nota}</p>}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="acciones">
            {enlace && (
              <a className="boton secundario" href={enlace} target="_blank" rel="noopener noreferrer">
                <Icono nombre="abrir" />
                Abrir enlace<span className="solo-lector"> de {titulo} (en otra pestaña)</span>
              </a>
            )}
            <button type="button" className="secundario solo-icono" onClick={onEditar} aria-label={`Editar ${titulo}`}>
              <Icono nombre="lapiz" />
            </button>
            <BotonConfirmar
              icono="papelera"
              pregunta="¿Borrar esta actividad? No se puede deshacer."
              confirmar="Sí, borrar"
              disabled={enviando}
              onConfirmar={enviar}
            >
              Borrar
            </BotonConfirmar>
          </div>
        </div>
      )}
    </article>
  )
}
