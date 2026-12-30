import { useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import Visor from '../components/Visor.jsx'
import Clave from './Clave.jsx'
import Detalle from './Detalle.jsx'
import PlazoCancelar from './PlazoCancelar.jsx'
import { prepararArchivo, subirBillete } from './billetes.js'
import { diaCorto } from './fechas.js'
import { TRANSPORTES, comoLlegar } from './transportes.js'
import { useEnvio } from './useEnvio.js'

const lista = new Intl.ListFormat('es')

// Los billetes guardados y un hueco para añadir más.
function Billetes({ transporte, viaje, ruta, onCambio }) {
  const { pedir } = useAuth()
  const entrada = useRef(null)
  const [anadiendo, setAnadiendo] = useState(false)
  const [de, setDe] = useState('')
  const [abierto, setAbierto] = useState(null)
  const [estado, setEstado] = useState({ ocupado: false, error: '' })
  const nombreDe = (billete) => viaje.participantes.find(({ id }) => id === billete.de)?.nombre

  async function hacer(accion) {
    setEstado({ ocupado: true, error: '' })
    try {
      await accion()
      setEstado({ ocupado: false, error: '' })
    } catch (err) {
      setEstado({ ocupado: false, error: err.message })
    }
  }
  function elegir(event) {
    const archivo = event.target.files[0]
    event.target.value = ''
    if (!archivo) return
    hacer(async () => {
      await subirBillete(pedir, ruta, await prepararArchivo(archivo), de)
      setAnadiendo(false)
      onCambio()
    })
  }

  return (
    <div className="billetes">
      {transporte.billetes.map((billete, i) => {
        const titulo = nombreDe(billete) ? `Billete de ${nombreDe(billete)}` : `Billete ${i + 1}`
        return (
          <div key={billete.id} className="billete">
            <button type="button" className="secundario" onClick={() => setAbierto({ titulo, ruta: `${ruta}/billetes/${billete.id}` })}>
              <Icono nombre="billete" />
              {titulo}
            </button>
            <BotonConfirmar
              icono="papelera"
              pregunta={`¿Borrar «${titulo}»? No se puede deshacer.`}
              confirmar="Sí, borrar"
              disabled={estado.ocupado}
              onConfirmar={() =>
                hacer(async () => {
                  await pedir(`${ruta}/billetes/${billete.id}`, { method: 'DELETE' })
                  onCambio()
                })
              }
            >
              Borrar {titulo}
            </BotonConfirmar>
          </div>
        )
      })}
      {anadiendo ? (
        <div className="cargar">
          <CampoFormulario id={`billete-de-${transporte.id}`} etiqueta="De quién es" como="select" valor={de} onChange={setDe} required={false}>
            <option value="">De todo el grupo</option>
            {viaje.participantes.map(({ id, nombre }) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </CampoFormulario>
          <input ref={entrada} type="file" accept="application/pdf,.pdf,image/*" hidden onChange={elegir} aria-label="Archivo del billete" />
          <div className="botones">
            <button type="button" className="secundario" onClick={() => setAnadiendo(false)}>
              Cancelar
            </button>
            <button type="button" disabled={estado.ocupado} onClick={() => entrada.current.click()}>
              {estado.ocupado ? 'Subiendo…' : 'Elegir PDF o foto'}
            </button>
          </div>
          <p>Lo podrá abrir todo el grupo.</p>
        </div>
      ) : (
        <button type="button" className="secundario anadir-billete" onClick={() => setAnadiendo(true)}>
          <Icono nombre="mas" />
          Añadir billete
        </button>
      )}
      {abierto && <Visor {...abierto} onCerrar={() => setAbierto(null)} />}
      {estado.error && (
        <p role="alert" className="error">
          {estado.error}
        </p>
      )}
    </div>
  )
}

function Transporte({ transporte, viaje, ruta, onEditar, onBorrar, onCambio }) {
  const { pedir } = useAuth()
  const { enviando, error, enviar } = useEnvio(onBorrar)
  const mantener = async () => {
    await pedir(`${ruta}/mantener`, { method: 'POST' })
    onCambio()
  }
  const tipo = TRANSPORTES[transporte.tipo]
  const van = viaje.participantes.filter(({ id }) => transporte.viajeros.includes(id))
  const quien = viaje.participantes.find(({ id }) => id === transporte.reservado_por)
  const todos = van.length === viaje.participantes.length && van.length > 1
  const otroDia = transporte.fecha_llegada && transporte.fecha_llegada !== transporte.fecha_salida
  return (
    <article className="tarjeta transporte" aria-label={`${tipo.nombre} de ${transporte.origen} a ${transporte.destino}`}>
      <header>
        <Icono nombre={tipo.icono} />
        <strong>{[transporte.compania ?? tipo.nombre, transporte.numero].filter(Boolean).join(' · ')}</strong>
        <span>{diaCorto(transporte.fecha_salida)}</span>
      </header>
      <div className="trayecto">
        <p>
          <strong>{transporte.hora_salida ?? '--:--'}</strong>
          <span>{transporte.origen}</span>
        </p>
        <Icono nombre="adelante" />
        <p>
          <strong>{transporte.hora_llegada ?? '--:--'}</strong>
          <span>{transporte.destino}</span>
          {otroDia && <small>{diaCorto(transporte.fecha_llegada)}</small>}
        </p>
      </div>
      <PlazoCancelar reserva={transporte} onMantener={mantener} />
      {transporte.localizador && (
        <div className="claves">
          <Clave nombre="Localizador" valor={transporte.localizador} />
        </div>
      )}
      <dl className="detalles">
        <Detalle icono="pin" nombre={tipo.donde}>
          {transporte.punto_salida}
        </Detalle>
        <Detalle icono="grupo" nombre="Quién va">
          {van.length > 0 && (todos ? 'Va todo el grupo' : lista.format(van.map(({ nombre }) => nombre)))}
        </Detalle>
        <Detalle icono="persona" nombre="Billetes comprados por">
          {quien && `Reservó ${quien.nombre}`}
        </Detalle>
        <Detalle icono="moneda" nombre="Precio">
          {transporte.precio}
        </Detalle>
        <Detalle icono="documento" nombre="Nota">
          {transporte.nota}
        </Detalle>
      </dl>
      <Billetes transporte={transporte} viaje={viaje} ruta={ruta} onCambio={onCambio} />
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="acciones">
        <a className="boton" href={comoLlegar(transporte.punto_salida ?? transporte.origen)} target="_blank" rel="noopener noreferrer">
          <Icono nombre="mapa" />
          Cómo llegar<span className="solo-lector"> a la salida (se abre en otra pestaña)</span>
        </a>
        {transporte.enlace && (
          <a className="boton secundario solo-icono" href={transporte.enlace} target="_blank" rel="noopener noreferrer" aria-label="Abrir el enlace">
            <Icono nombre="abrir" />
          </a>
        )}
        <button type="button" className="secundario solo-icono" onClick={onEditar} aria-label="Editar">
          <Icono nombre="lapiz" />
        </button>
        <BotonConfirmar
          icono="papelera"
          pregunta="¿Borrar este transporte y sus billetes? No se puede deshacer."
          confirmar="Sí, borrar"
          disabled={enviando}
          onConfirmar={enviar}
        >
          Borrar
        </BotonConfirmar>
      </div>
    </article>
  )
}

export default Transporte
