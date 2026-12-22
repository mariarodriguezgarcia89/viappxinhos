import { useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import { useEnvio } from './useEnvio.js'

// Si es nuevo, propone las fechas del viaje.
function FormularioAlojamiento({ alojamiento, viaje, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState(() => ({
    nombre: alojamiento?.nombre ?? '',
    direccion: alojamiento?.direccion ?? '',
    enlace_reserva: alojamiento?.enlace_reserva ?? '',
    fecha_entrada: alojamiento?.fecha_entrada ?? viaje.fecha_inicio,
    fecha_salida: alojamiento?.fecha_salida ?? viaje.fecha_fin,
  }))
  const { enviando, error, campos, enviar } = useEnvio(() => onGuardar(datos))
  const campo = (clave) => ({
    id: `alojamiento-${clave}`,
    valor: datos[clave],
    onChange: (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor })),
    error: campos[clave],
  })

  return (
    <form className="tarjeta" onSubmit={enviar} aria-label={alojamiento ? 'Editar alojamiento' : 'Nuevo alojamiento'}>
      <CampoFormulario {...campo('nombre')} etiqueta="Nombre" maxLength={120} autoComplete="off" autoFocus />
      <CampoFormulario {...campo('direccion')} etiqueta="Dirección" maxLength={250} autoComplete="off" />
      <CampoFormulario
        {...campo('enlace_reserva')}
        etiqueta="Enlace de la reserva (opcional)"
        tipo="url"
        placeholder="https://"
        maxLength={2000}
        autoComplete="off"
        required={false}
      />
      <div className="campos-fecha">
        <CampoFormulario {...campo('fecha_entrada')} etiqueta="Entrada" tipo="date" />
        <CampoFormulario {...campo('fecha_salida')} etiqueta="Salida" tipo="date" min={datos.fecha_entrada || undefined} />
      </div>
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
