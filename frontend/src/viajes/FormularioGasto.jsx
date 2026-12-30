import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import ElegirViajeros from './ElegirViajeros.jsx'
import { CATEGORIAS } from './categorias.js'
import { aEuros, useCambio } from './cambio.js'
import { enEuros, enMoneda, leerImporte, paraEscribir } from './dinero.js'
import ElegirMoneda from './ElegirMoneda.jsx'
import { diaCorto, fechaDeHoy } from './fechas.js'
import { useEnvio } from './useEnvio.js'

// 'gasto' es el que se edita. En uno nuevo, 'propuesta' trae entre quiénes y lo que se sepa (por ejemplo, de
// una reserva). 'personas' es el grupo y quien ya no esté; 'monedas', las que se usan en el viaje.
function FormularioGasto({ gasto, propuesta, personas, monedas, onGuardar, onBorrar, onCancelar }) {
  const { usuaria } = useAuth()
  const inicial = {
    concepto: '',
    categoria: 'comida',
    fecha: fechaDeHoy(),
    pagado_por: usuaria.id,
    entre: [],
    reserva_id: null,
    ...propuesta,
    ...gasto,
  }
  const [datos, setDatos] = useState(inicial)
  const [importe, setImporte] = useState(paraEscribir(inicial.importe ?? inicial.centimos))
  const [moneda, setMoneda] = useState(inicial.moneda ?? 'EUR')
  // Los euros puestos a mano (o los que ya tenía el gasto) mandan sobre el cambio oficial. null: los del cambio
  const [aMano, setAMano] = useState(gasto?.moneda ? paraEscribir(gasto.centimos) : null)
  const [corrigiendo, setCorrigiendo] = useState(false)
  const { cambio, fecha: diaDelCambio, buscando } = useCambio(moneda, datos.fecha)
  const enOtra = moneda !== 'EUR'
  const cantidad = leerImporte(importe)
  const segunCambio = cantidad && cambio ? aEuros(cantidad, cambio) : null
  const centimos = !enOtra ? cantidad : aMano === null ? segunCambio : leerImporte(aMano)
  const pedirEuros = enOtra && (corrigiendo || (!buscando && !cambio))
  const guardar = useEnvio(() =>
    onGuardar({
      concepto: datos.concepto,
      centimos,
      categoria: datos.categoria,
      fecha: datos.fecha,
      pagado_por: datos.pagado_por,
      entre: datos.entre,
      reserva_id: datos.reserva_id,
      moneda: enOtra ? moneda : null,
      importe: enOtra ? cantidad : null,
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
  // Al cambiar lo que se pagó, los euros se vuelven a calcular
  const recalcular = (poner) => (valor) => {
    poner(valor)
    setAMano(null)
    setCorrigiendo(false)
  }
  const ocupado = guardar.enviando || borrar.enviando
  const error = guardar.error || borrar.error

  return (
    <form className="tarjeta" onSubmit={guardar.enviar} aria-label={gasto ? 'Editar gasto' : 'Nuevo gasto'}>
      <div className="cuanto">
        <CampoFormulario
          id="gasto-importe"
          etiqueta="Cuánto"
          valor={importe}
          onChange={recalcular(setImporte)}
          error={campos.importe ?? (pedirEuros ? undefined : campos.centimos)}
          inputMode="decimal"
          placeholder="0,00"
          maxLength={16}
          autoComplete="off"
          autoFocus={!gasto}
        />
        <ElegirMoneda
          id="gasto-moneda"
          valor={moneda}
          onChange={recalcular(setMoneda)}
          primero={monedas}
          error={campos.moneda}
        />
      </div>
      {pedirEuros && (
        <CampoFormulario
          id="gasto-euros"
          etiqueta={cambio ? 'Lo que te cobraron, en euros' : 'No se sabe el cambio: pon tú los euros'}
          valor={aMano ?? ''}
          onChange={setAMano}
          error={campos.centimos}
          inputMode="decimal"
          placeholder="0,00"
          maxLength={14}
          autoComplete="off"
        />
      )}
      {enOtra && !pedirEuros && (
        <div className="cambio" role="status">
          <p>
            {buscando && aMano === null && 'Buscando el cambio…'}
            {centimos > 0 && (
              <>
                Son <strong>{enEuros(centimos)}</strong>
              </>
            )}
            {cambio && aMano === null && (
              <small>
                1 € = {enMoneda(Math.round(cambio * 100), moneda)}, cambio del {diaCorto(diaDelCambio)}
              </small>
            )}
          </p>
          {centimos > 0 && (
            <button
              type="button"
              className="secundario"
              onClick={() => {
                setAMano(paraEscribir(centimos))
                setCorrigiendo(true)
              }}
            >
              Me cobraron otra cosa
            </button>
          )}
        </div>
      )}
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
        <button type="submit" disabled={ocupado || (enOtra && buscando && aMano === null)}>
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
