import { useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import { TIPOS } from './tipos.js'
import { useEnvio } from './useEnvio.js'

// Recibe la actividad que se edita o, si es nueva, solo { fecha } con el día elegido.
function FormularioActividad({ actividad, viaje, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState(() => ({
    titulo: actividad.titulo ?? '',
    tipo: actividad.tipo ?? 'otro',
    fecha: actividad.fecha,
    hora: actividad.hora ?? '',
    lugar: actividad.lugar ?? '',
    enlace: actividad.enlace ?? '',
    nota: actividad.nota ?? '',
  }))
  const { enviando, error, campos, enviar } = useEnvio(() => onGuardar(datos))
  const campo = (clave) => ({
    id: `actividad-${clave}`,
    valor: datos[clave],
    onChange: (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor })),
    error: campos[clave],
    autoComplete: 'off',
  })

  return (
    <form className="tarjeta" onSubmit={enviar} aria-label={actividad.id ? 'Editar actividad' : 'Nueva actividad'}>
      <CampoFormulario {...campo('titulo')} etiqueta="Qué" maxLength={120} autoFocus />
      <CampoFormulario {...campo('tipo')} etiqueta="Tipo" como="select">
        {Object.entries(TIPOS).map(([id, nombre]) => (
          <option key={id} value={id}>
            {nombre}
          </option>
        ))}
      </CampoFormulario>
      <div className="campos-fecha">
        <CampoFormulario
          {...campo('fecha')}
          etiqueta="Día"
          tipo="date"
          min={viaje.fecha_inicio}
          max={viaje.fecha_fin}
        />
        <CampoFormulario {...campo('hora')} etiqueta="Hora (opcional)" tipo="time" required={false} />
      </div>
      <CampoFormulario {...campo('lugar')} etiqueta="Lugar (opcional)" maxLength={200} required={false} />
      <CampoFormulario
        {...campo('enlace')}
        etiqueta="Enlace (opcional)"
        tipo="url"
        placeholder="https://"
        maxLength={2000}
        required={false}
      />
      <CampoFormulario
        {...campo('nota')}
        etiqueta="Nota (opcional)"
        como="textarea"
        rows={3}
        maxLength={1000}
        required={false}
      />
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

export default FormularioActividad
