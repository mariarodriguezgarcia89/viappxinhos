import { useState } from 'react'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import BotonMostrar from '../components/BotonMostrar.jsx'
import Icono from '../components/Icono.jsx'
import Foto from '../fotos/Foto.jsx'
import Clave from './Clave.jsx'
import Detalle from './Detalle.jsx'
import PlazoCancelar from './PlazoCancelar.jsx'
import { diaCorto } from './fechas.js'
import { quienEs } from './personas.js'
import { SITIOS } from './sitios.js'
import { useEnvio } from './useEnvio.js'

// Número y PIN: lo que piden al llegar. El PIN sale tapado hasta que alguien lo pide.
function Claves({ numero, pin }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="claves">
      {numero && <Clave nombre="Número de reserva" valor={numero} />}
      {pin && (
        <div>
          <p>
            <span>PIN</span>
            <strong>{visible ? pin : <span aria-label="Oculto">••••</span>}</strong>
          </p>
          <BotonMostrar visible={visible} onChange={setVisible} que="el PIN" />
        </div>
      )}
    </div>
  )
}

function Alojamiento({ alojamiento, viaje, onEditar, onBorrar, onMantener }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  const quien = quienEs(viaje, alojamiento.reservado_por)
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alojamiento.direccion)}`
  return (
    <article className="tarjeta alojamiento">
      {alojamiento.foto && (
        <div className="tarjeta-foto">
          <Foto foto={alojamiento.foto} viajeId={viaje.id} />
        </div>
      )}
      <header>
        <span className="loseta-icono">
          <Icono nombre="cama" />
        </span>
        <h3>{alojamiento.nombre}</h3>
        {alojamiento.sitio && <span className="etiqueta sitio">{SITIOS[alojamiento.sitio]}</span>}
      </header>
      <dl className="estancia">
        <div>
          <dt>Entrada</dt>
          <dd>{diaCorto(alojamiento.fecha_entrada)}</dd>
          {alojamiento.hora_entrada && <dd>desde las {alojamiento.hora_entrada}</dd>}
        </div>
        <Icono nombre="adelante" />
        <div>
          <dt>Salida</dt>
          <dd>{diaCorto(alojamiento.fecha_salida)}</dd>
          {alojamiento.hora_salida && <dd>hasta las {alojamiento.hora_salida}</dd>}
        </div>
      </dl>
      <PlazoCancelar reserva={alojamiento} onMantener={onMantener} />
      {(alojamiento.numero_reserva || alojamiento.pin) && (
        <Claves numero={alojamiento.numero_reserva} pin={alojamiento.pin} />
      )}
      <dl className="detalles">
        <Detalle icono="pin" nombre="Dirección">
          {alojamiento.direccion}
        </Detalle>
        <Detalle icono="persona" nombre="Reserva hecha por">
          {quien && `Reservó ${quien.nombre}`}
        </Detalle>
        <Detalle icono="llave" nombre="Habitación">
          {alojamiento.habitacion}
        </Detalle>
        <Detalle icono="grupo" nombre="Personas">
          {alojamiento.huespedes}
        </Detalle>
        <Detalle icono="taza" nombre="Desayuno">
          {alojamiento.desayuno !== null && (alojamiento.desayuno ? 'Desayuno incluido' : 'Sin desayuno')}
        </Detalle>
        <Detalle icono="moneda" nombre="Precio">
          {alojamiento.precio}
        </Detalle>
        <Detalle icono="calendario" nombre="Cancelación">
          {alojamiento.cancelacion}
        </Detalle>
        <Detalle icono="telefono" nombre="Teléfono">
          {alojamiento.telefono && (
            <a href={`tel:${alojamiento.telefono.replace(/[^\d+]/g, '')}`}>{alojamiento.telefono}</a>
          )}
        </Detalle>
        <Detalle icono="documento" nombre="Nota">
          {alojamiento.nota}
        </Detalle>
      </dl>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="acciones">
        <a className="boton" href={mapa} target="_blank" rel="noopener noreferrer">
          <Icono nombre="mapa" />
          Mapa<span className="solo-lector"> de {alojamiento.nombre} (se abre en otra pestaña)</span>
        </a>
        {alojamiento.enlace_reserva && (
          <a className="boton" href={alojamiento.enlace_reserva} target="_blank" rel="noopener noreferrer">
            <Icono nombre="abrir" />
            Web<span className="solo-lector"> de {alojamiento.nombre} (se abre en otra pestaña)</span>
          </a>
        )}
        <button type="button" className="secundario solo-icono" onClick={onEditar} aria-label="Editar">
          <Icono nombre="lapiz" />
        </button>
        <BotonConfirmar
          icono="papelera"
          pregunta="¿Borrar este alojamiento? No se puede deshacer."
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

export default Alojamiento
