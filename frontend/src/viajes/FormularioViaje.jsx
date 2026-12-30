import { useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import ElegirFoto from '../fotos/ElegirFoto.jsx'
import { useFoto } from '../fotos/useFoto.js'
import { useEnvio } from './useEnvio.js'

const VACIO = { nombre: '', destino: '', fecha_inicio: '', fecha_fin: '' }

// Sirve para crear y para editar. 'onGuardar' recibe los datos y hace la petición.
function FormularioViaje({ viaje, boton, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState(() =>
    Object.fromEntries(Object.keys(VACIO).map((clave) => [clave, viaje?.[clave] ?? ''])),
  )
  const foto = useFoto(viaje?.foto, { viajeId: viaje?.id, sitio: viaje?.destino })
  const { enviando, error, campos, enviar } = useEnvio(async () =>
    onGuardar({ ...datos, foto: await foto.preparar(datos.destino) }),
  )
  const campo = (clave) => ({
    id: clave,
    valor: datos[clave],
    onChange: (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor })),
    error: campos[clave],
  })

  return (
    <form onSubmit={enviar}>
      <CampoFormulario {...campo('nombre')} etiqueta="Nombre del viaje" maxLength={80} autoComplete="off" />
      <CampoFormulario
        {...campo('destino')}
        etiqueta="Destino"
        maxLength={120}
        autoComplete="off"
        onBlur={() => foto.proponer(datos.destino)}
      />
      <div className="campos-fecha">
        <CampoFormulario {...campo('fecha_inicio')} etiqueta="Ida" tipo="date" />
        <CampoFormulario {...campo('fecha_fin')} etiqueta="Vuelta" tipo="date" min={datos.fecha_inicio || undefined} />
      </div>
      <ElegirFoto control={foto} viajeId={viaje?.id} sitio={datos.destino} />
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
          {enviando ? 'Guardando…' : boton}
        </button>
      </div>
    </form>
  )
}

export default FormularioViaje
