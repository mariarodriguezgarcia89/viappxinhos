import { useState } from 'react'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import { leerImporte, paraEscribir } from './dinero.js'
import { useEnvio } from './useEnvio.js'

// Corregir cuánto y cuándo. Si se equivocaron las personas, es otro pago: se borra.
function FormularioPago({ pago, quienes, onGuardar, onBorrar, onCancelar }) {
  const [importe, setImporte] = useState(paraEscribir(pago.centimos))
  const [fecha, setFecha] = useState(pago.fecha)
  const guardar = useEnvio(() => onGuardar({ centimos: leerImporte(importe), fecha }))
  const borrar = useEnvio(onBorrar)
  const ocupado = guardar.enviando || borrar.enviando
  const error = guardar.error || borrar.error
  return (
    <form className="tarjeta" onSubmit={guardar.enviar} aria-label="Editar pago">
      <h3>{quienes}</h3>
      <div className="campos-fecha">
        <CampoFormulario
          id="pago-importe"
          etiqueta="Cuánto, en euros"
          valor={importe}
          onChange={setImporte}
          error={guardar.campos.centimos}
          inputMode="decimal"
          maxLength={14}
          autoComplete="off"
        />
        <CampoFormulario
          id="pago-fecha"
          etiqueta="Día"
          tipo="date"
          valor={fecha}
          onChange={setFecha}
          error={guardar.campos.fecha}
        />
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
        <button type="submit" disabled={ocupado}>
          {guardar.enviando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      <BotonConfirmar
        pregunta="¿Borrar este pago? La deuda volverá a salir."
        confirmar="Sí, borrar"
        disabled={ocupado}
        onConfirmar={borrar.enviar}
      >
        Borrar pago
      </BotonConfirmar>
    </form>
  )
}

export default FormularioPago
