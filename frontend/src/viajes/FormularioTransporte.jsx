import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { extraerBillete } from '../reserva/extraerBillete.js'
import CargarPdf from './CargarPdf.jsx'
import ElegirViajeros from './ElegirViajeros.jsx'
import { prepararArchivo } from './billetes.js'
import { grupoCon } from './personas.js'
import { TRANSPORTES } from './transportes.js'
import { useEnvio } from './useEnvio.js'

const CAMPOS = [
  'tipo',
  'origen',
  'destino',
  'fecha_salida',
  'hora_salida',
  'fecha_llegada',
  'hora_llegada',
  'punto_salida',
  'compania',
  'numero',
  'localizador',
  'cancelar_hasta',
  'precio',
  'enlace',
  'nota',
  'reservado_por',
]
const NECESARIOS = { origen: 'de dónde sale', destino: 'a dónde va', fecha_salida: 'el día', hora_salida: 'la hora' }

// 'transporte' es el que se edita. En uno nuevo, 'propuesta' trae lo que se puede adelantar.
// 'onGuardar' recibe los datos y, si se ha cargado un PDF, el billete para subirlo.
function FormularioTransporte({ transporte, propuesta, viaje, onGuardar, onCancelar }) {
  const { usuaria } = useAuth()
  const inicial = transporte ?? { tipo: 'avion', reservado_por: usuaria.id, ...propuesta }
  const [datos, setDatos] = useState(() => Object.fromEntries(CAMPOS.map((clave) => [clave, inicial[clave] ?? ''])))
  const [viajeros, setViajeros] = useState(() => {
    const grupo = viaje.participantes.map(({ id }) => id)
    return transporte ? grupo.filter((id) => transporte.viajeros.includes(id)) : grupo
  })
  const [archivo, setArchivo] = useState(null)
  const { enviando, error, campos, enviar } = useEnvio(async () =>
    onGuardar({ ...datos, viajeros }, archivo && (await prepararArchivo(archivo))),
  )
  const campo = (clave) => ({
    id: `transporte-${clave}`,
    valor: datos[clave],
    onChange: (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor })),
    error: campos[clave],
    autoComplete: 'off',
  })
  const opcional = (clave) => ({ ...campo(clave), required: false })
  const tipo = TRANSPORTES[datos.tipo]

  function cargar(pdf, elegido) {
    const leidos = extraerBillete(pdf, viaje)
    setDatos((anterior) => ({ ...anterior, ...leidos }))
    setArchivo(elegido)
    return leidos
  }

  return (
    <form className="tarjeta" onSubmit={enviar} aria-label={transporte ? 'Editar transporte' : 'Nuevo transporte'}>
      <CargarPdf
        boton="Cargar billete"
        ayuda="El PDF del billete: rellena los datos y se guarda para todo el grupo."
        etiqueta="PDF del billete"
        necesarios={NECESARIOS}
        onPdf={cargar}
      />
      {archivo && (
        <p className="adjunto">
          <Icono nombre="billete" />
          <span>{archivo.name}</span>
          <button type="button" className="secundario solo-icono" onClick={() => setArchivo(null)} aria-label="No guardar el PDF">
            <Icono nombre="papelera" />
          </button>
        </p>
      )}
      <fieldset className="tipos">
        <legend>En qué vamos</legend>
        {Object.entries(TRANSPORTES).map(([id, { nombre, icono }]) => (
          <label key={id}>
            <input type="radio" name="transporte-tipo" value={id} checked={datos.tipo === id} onChange={() => campo('tipo').onChange(id)} />
            <span>
              <Icono nombre={icono} />
              {nombre}
            </span>
          </label>
        ))}
      </fieldset>
      <CampoFormulario {...campo('origen')} etiqueta="Desde" maxLength={120} />
      <CampoFormulario {...campo('destino')} etiqueta="Hasta" maxLength={120} />
      <div className="campos-fecha">
        <CampoFormulario {...campo('fecha_salida')} etiqueta="Día de salida" tipo="date" />
        <CampoFormulario {...opcional('hora_salida')} etiqueta="Sale a las" tipo="time" />
        <CampoFormulario {...opcional('fecha_llegada')} etiqueta="Día de llegada" tipo="date" min={datos.fecha_salida || undefined} />
        <CampoFormulario {...opcional('hora_llegada')} etiqueta="Llega a las" tipo="time" />
      </div>
      <CampoFormulario {...opcional('punto_salida')} etiqueta={`${tipo.donde} (opcional)`} maxLength={250} />
      <ElegirViajeros
        titulo="Quién va"
        personas={viaje.participantes}
        elegidas={viajeros}
        onChange={setViajeros}
        error={campos.viajeros}
      />
      <fieldset className="grupo-campos">
        <legend>El billete (opcional)</legend>
        <div className="campos-fecha">
          <CampoFormulario {...opcional('compania')} etiqueta="Compañía" maxLength={80} />
          <CampoFormulario {...opcional('numero')} etiqueta={tipo.numero} maxLength={40} />
          <CampoFormulario {...opcional('localizador')} etiqueta="Localizador" maxLength={40} />
          <CampoFormulario {...opcional('precio')} etiqueta="Precio" maxLength={60} />
        </div>
        <CampoFormulario
          {...opcional('cancelar_hasta')}
          etiqueta="Último día para cancelar gratis"
          tipo="date"
          max={datos.fecha_salida || undefined}
        />
        <CampoFormulario {...opcional('reservado_por')} etiqueta="Reservó" como="select">
          <option value="">Sin indicar</option>
          {grupoCon(viaje, transporte?.reservado_por).map((persona) => (
            <option key={persona.id} value={persona.id}>
              {persona.nombre}
            </option>
          ))}
        </CampoFormulario>
        <CampoFormulario {...opcional('enlace')} etiqueta="Enlace" tipo="url" placeholder="https://" maxLength={2000} />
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

export default FormularioTransporte
