import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import ElegirViajeros from './ElegirViajeros.jsx'
import { CATEGORIAS } from './categorias.js'
import { enEuros, leerImporte, paraEscribir } from './dinero.js'
import { fechaDeHoy } from './fechas.js'
import { useEnvio } from './useEnvio.js'

// 'gasto' es el que se edita. En uno nuevo, 'propuesta' trae lo que se sepa (por ejemplo, de una reserva).
// 'personas' es el grupo y quien ya no esté pero salga en ese gasto.
function FormularioGasto({ gasto, propuesta, personas, onGuardar, onBorrar, onCancelar }) {
  const { usuaria } = useAuth()
  const inicial = {
    concepto: '',
    categoria: 'comida',
    fecha: fechaDeHoy(),
    pagado_por: usuaria.id,
    entre: personas.map(({ id }) => id),
    reserva_id: null,
    ...propuesta,
    ...gasto,
  }
  const [datos, setDatos] = useState(inicial)
  const [importe, setImporte] = useState(paraEscribir(inicial.centimos))
  const centimos = leerImporte(importe)
  const guardar = useEnvio(() =>
    onGuardar({
      concepto: datos.concepto,
      centimos,
      categoria: datos.categoria,
      fecha: datos.fecha,
      pagado_por: datos.pagado_por,
      entre: datos.entre,
      reserva_id: datos.reserva_id,
    }),
  )
  const borrar = useEnvio(() => onBorrar())
  const { campos } = guardar
  const cambiar = (clave) => (valor) => setDatos((anterior) => ({ ...anterior, [clave]: valor }))
  const campo = (clave) => ({
    id: `gasto-${clave}`,
    valor: datos[clave],
    onChange: cambiar(clave),
    error: campos[clave],
    autoComplete: 'off',
  })
  const ocupado = guardar.enviando || borrar.enviando
  const error = guardar.error || borrar.error

  return (
    <form className="tarjeta" onSubmit={guardar.enviar} aria-label={gasto ? 'Editar gasto' : 'Nuevo gasto'}>
      <CampoFormulario
        id="gasto-centimos"
        etiqueta="Cuánto (€)"
        valor={importe}
        onChange={setImporte}
        error={campos.centimos}
        inputMode="decimal"
        placeholder="0,00"
        maxLength={14}
        autoComplete="off"
        autoFocus={!gasto}
      />
      <CampoFormulario {...campo('concepto')} etiqueta="Qué" placeholder="Cena, taxi, entradas…" maxLength={120} />
      <fieldset className="tipos">
        <legend>De qué es</legend>
        {Object.entries(CATEGORIAS).map(([id, { nombre, icono }]) => (
          <label key={id}>
            <input
              type="radio"
              name="gasto-categoria"
              value={id}
              checked={datos.categoria === id}
              onChange={() => cambiar('categoria')(id)}
            />
            <span>
              <Icono nombre={icono} />
              {nombre}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="campos-fecha">
        <CampoFormulario {...campo('pagado_por')} etiqueta="Ha pagado" como="select">
          {personas.map(({ id, nombre }) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </CampoFormulario>
        <CampoFormulario {...campo('fecha')} etiqueta="Día" tipo="date" />
      </div>
      <ElegirViajeros
        titulo="A repartir entre"
        personas={personas}
        elegidas={datos.entre}
        onChange={cambiar('entre')}
        error={campos.entre}
      />
      <p className="suave" role="status">
        {centimos > 0 && datos.entre.length > 0
          ? `Toca a ${enEuros(centimos / datos.entre.length)} por persona.`
          : ' '}
      </p>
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
      {gasto && (
        <BotonConfirmar
          pregunta={`¿Borrar «${gasto.concepto}»? Cambian las cuentas de todo el grupo.`}
          confirmar="Sí, borrar"
          disabled={ocupado}
          onConfirmar={borrar.enviar}
        >
          Borrar gasto
        </BotonConfirmar>
      )}
    </form>
  )
}

export default FormularioGasto
