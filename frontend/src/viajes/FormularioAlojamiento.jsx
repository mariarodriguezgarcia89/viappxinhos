import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import ElegirFoto from '../fotos/ElegirFoto.jsx'
import { useFoto } from '../fotos/useFoto.js'
import CargarReserva from './CargarReserva.jsx'
import { grupoCon } from './personas.js'
import { SITIOS } from './sitios.js'
import { useEnvio } from './useEnvio.js'

const OPCIONALES = [
  'sitio',
  'enlace_reserva',
  'hora_entrada',
  'hora_salida',
  'reservado_por',
  'numero_reserva',
  'pin',
  'habitacion',
  'huespedes',
  'precio',
  'cancelar_hasta',
  'cancelacion',
  'telefono',
  'nota',
]
// El desayuno es sí, no o no se sabe: en el formulario va como texto.
const aTexto = (desayuno) => (desayuno === true ? 'si' : desayuno === false ? 'no' : '')
const aValor = { si: true, no: false }

// Si es nuevo, propone las fechas del viaje y que ha reservado quien lo añade.
function FormularioAlojamiento({ alojamiento, viaje, onGuardar, onCancelar }) {
  const { usuaria } = useAuth()
  const [datos, setDatos] = useState(() => ({
    ...Object.fromEntries(OPCIONALES.map((clave) => [clave, alojamiento?.[clave] ?? ''])),
    nombre: alojamiento?.nombre ?? '',
    direccion: alojamiento?.direccion ?? '',
    fecha_entrada: alojamiento?.fecha_entrada ?? viaje.fecha_inicio,
    fecha_salida: alojamiento?.fecha_salida ?? viaje.fecha_fin,
    desayuno: aTexto(alojamiento?.desayuno),
    ...(!alojamiento && { reservado_por: usuaria.id }),
  }))
  // Aquí no se propone sola: saldría la de otro hotel. Viene en el PDF o se elige a mano.
  const foto = useFoto(alojamiento?.foto, { viajeId: viaje.id, ciudad: viaje.destino })
  const { enviando, error, campos, enviar } = useEnvio(async () =>
    onGuardar({ ...datos, desayuno: aValor[datos.desayuno] ?? null, foto: await foto.preparar() }),
  )
  const campo = (clave) => ({
    id: `alojamiento-${clave}`,
    valor: datos[clave],
    onChange: (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor })),
    error: campos[clave],
    autoComplete: 'off',
  })
  const opcional = (clave) => ({ ...campo(clave), required: false })
  const rellenar = ({ desayuno, ...leidos }, fotoDelPdf) => {
    if (fotoDelPdf && !foto.foto) foto.elegir(fotoDelPdf)
    setDatos((anterior) => ({
      ...anterior,
      ...leidos,
      // Quien tiene el PDF suele ser quien ha reservado
      reservado_por: anterior.reservado_por || usuaria.id,
      ...(desayuno !== undefined && { desayuno: aTexto(desayuno) }),
    }))
  }

  return (
    <form className="tarjeta" onSubmit={enviar} aria-label={alojamiento ? 'Editar alojamiento' : 'Nuevo alojamiento'}>
      <CargarReserva viaje={viaje} onDatos={rellenar} />
      <CampoFormulario {...campo('nombre')} etiqueta="Nombre" maxLength={120} />
      <CampoFormulario {...campo('direccion')} etiqueta="Dirección" maxLength={250} />
      <ElegirFoto control={foto} viajeId={viaje.id} sitio={datos.nombre} />
      <div className="campos-fecha">
        <CampoFormulario {...campo('fecha_entrada')} etiqueta="Entrada" tipo="date" />
        <CampoFormulario {...opcional('hora_entrada')} etiqueta="Desde las" tipo="time" />
        <CampoFormulario {...campo('fecha_salida')} etiqueta="Salida" tipo="date" min={datos.fecha_entrada || undefined} />
        <CampoFormulario {...opcional('hora_salida')} etiqueta="Hasta las" tipo="time" />
      </div>
      <fieldset className="grupo-campos">
        <legend>La reserva (opcional)</legend>
        <div className="campos-fecha">
          <CampoFormulario {...opcional('sitio')} etiqueta="Hecha en" como="select">
            <option value="">Sin indicar</option>
            {Object.entries(SITIOS).map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </CampoFormulario>
          <CampoFormulario {...opcional('reservado_por')} etiqueta="Reservó" como="select">
            <option value="">Sin indicar</option>
            {grupoCon(viaje, alojamiento?.reservado_por).map((persona) => (
              <option key={persona.id} value={persona.id}>
                {persona.nombre}
              </option>
            ))}
          </CampoFormulario>
          <CampoFormulario {...opcional('numero_reserva')} etiqueta="Número" maxLength={40} />
          <CampoFormulario {...opcional('pin')} etiqueta="PIN" maxLength={20} />
          <CampoFormulario {...opcional('precio')} etiqueta="Precio" maxLength={60} />
          <CampoFormulario {...opcional('desayuno')} etiqueta="Desayuno" como="select">
            <option value="">Sin indicar</option>
            <option value="si">Incluido</option>
            <option value="no">No incluido</option>
          </CampoFormulario>
        </div>
        <CampoFormulario {...opcional('habitacion')} etiqueta="Habitación" maxLength={200} />
        <CampoFormulario {...opcional('huespedes')} etiqueta="Personas" maxLength={100} />
        <CampoFormulario
          {...opcional('cancelar_hasta')}
          etiqueta="Último día para cancelar gratis"
          tipo="date"
          max={datos.fecha_entrada || undefined}
        />
        <CampoFormulario {...opcional('cancelacion')} etiqueta="Condiciones de cancelación" como="textarea" rows={2} maxLength={300} />
        <CampoFormulario {...opcional('telefono')} etiqueta="Teléfono" tipo="tel" maxLength={40} />
        <CampoFormulario
          {...opcional('enlace_reserva')}
          etiqueta="Página del alojamiento"
          tipo="url"
          placeholder="https://"
          maxLength={2000}
        />
        <CampoFormulario {...opcional('nota')} etiqueta="Nota" como="textarea" rows={3} maxLength={1000} />
      </fieldset>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

export default FormularioAlojamiento
