import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import FormularioGasto from './FormularioGasto.jsx'
import FormularioPago from './FormularioPago.jsx'
import { CATEGORIAS } from './categorias.js'
import Puertas from './Puertas.jsx'
import { enEuros, enMoneda, euros } from './dinero.js'
import { diaCorto } from './fechas.js'
import { quienEs } from './personas.js'
import { DE_GASTOS } from './secciones.js'
import { useDatos } from './useDatos.js'
import { useMonedas } from './useMonedas.js'

// Fuera del componente para que solo mueva la pantalla al aparecer
const aLaVista = (nodo) => nodo?.scrollIntoView()

const YA_NO_ESTA = 'Alguien que ya no está'

// Lo primero que se quiere saber: cómo voy yo.
function Resumen({ total, miParte, saldo, leToca }) {
  const estado = saldo > 0 ? 'cobra' : saldo < 0 ? 'debe' : 'en-paz'
  return (
    <div className="tarjeta resumen-gastos" data-estado={estado}>
      <p className="mi-saldo" role="status">
        {saldo === 0 ? (
          <strong>Estás en paz</strong>
        ) : (
          <>
            <span>{saldo > 0 ? 'Te deben' : 'Debes'}</span>
            <strong>{enEuros(Math.abs(saldo))}</strong>
          </>
        )}
      </p>
      <dl>
        <div>
          <dt>Total del viaje</dt>
          <dd>{enEuros(total)}</dd>
        </div>
        <div>
          <dt>Tu parte</dt>
          <dd>{enEuros(miParte)}</dd>
        </div>
      </dl>
      {leToca && (
        <p className="le-toca">
          <Icono nombre="moneda" />
          <span>
            Lo próximo <strong>{leToca}</strong>
          </span>
        </p>
      )}
    </div>
  )
}

function Pago({ pago, quienes, onEditar }) {
  return (
    <li className="pago">
      <button type="button" onClick={onEditar}>
        <span className="loseta-icono">
          <Icono nombre="cambiar" />
        </span>
        <span className="que">
          {quienes}
          <small>Pago · {diaCorto(pago.fecha)}</small>
        </span>
        <strong>{enEuros(pago.centimos)}</strong>
        <span className="solo-lector">Editar</span>
      </button>
    </li>
  )
}

// Reservas con precio en euros que nadie ha pasado a los gastos.
function useReservasSinApuntar(viaje, gastos) {
  const alojamientos = useDatos(`/viajes/${viaje.id}/alojamientos`).datos?.alojamientos ?? []
  const transportes = useDatos(`/viajes/${viaje.id}/transportes`).datos?.transportes ?? []
  const apuntadas = new Set(gastos.map(({ reserva_id }) => reserva_id))
  const grupo = viaje.participantes.map(({ id }) => id)
  const deReserva = (reserva, resto) => ({
    reserva_id: reserva.id,
    centimos: euros(reserva.precio),
    ...(reserva.reservado_por && { pagado_por: reserva.reservado_por }),
    ...resto,
  })
  return [
    ...alojamientos.map((a) => deReserva(a, { concepto: a.nombre, categoria: 'alojamiento' })),
    ...transportes.map((t) => {
      const van = grupo.filter((id) => t.viajeros.includes(id))
      const concepto = `${t.origen} → ${t.destino}`.slice(0, 120)
      return deReserva(t, { concepto, categoria: 'transporte', ...(van.length > 0 && { entre: van }) })
    }),
  ].filter(({ reserva_id, centimos }) => centimos > 0 && !apuntadas.has(reserva_id))
}

function Gastos({ viaje }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/gastos`
  const { datos, error, recargar } = useDatos(ruta)
  const sinApuntar = useReservasSinApuntar(viaje, datos?.gastos ?? [])
  const monedas = useMonedas(viaje, datos?.gastos)
  // null: ninguno · { nuevo: propuesta } · { id } del que se edita
  // Desde el conversor se llega con lo que se quiere apuntar
  const { state } = useLocation()
  const navigate = useNavigate()
  const [editando, setEditando] = useState(state?.nuevo ? { nuevo: state.nuevo } : null)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { gastos, total, mi_parte, saldos, deudas } = datos

  const nombre = (id) => quienEs(viaje, id)?.nombre ?? YA_NO_ESTA
  // Quien se bajó del viaje puede tener parte en un gasto, pero hay que marcarle a propósito
  const gente = [
    ...viaje.participantes,
    ...(viaje.bajas ?? []).map((persona) => ({ ...persona, nombre: `${persona.nombre} (ya no va)` })),
  ]
  const personasDe = (gasto) => [
    ...gente,
    ...[...new Set([gasto.pagado_por, ...gasto.entre])]
      .filter((id) => !gente.some((persona) => persona.id === id))
      .map((id) => ({ id, nombre: YA_NO_ESTA })),
  ]
  // Quien va más por debajo del grupo, para que las cuentas se igualen solas
  const [ultima] = viaje.participantes.toSorted((a, b) => (saldos[a.id] ?? 0) - (saldos[b.id] ?? 0))
  const leToca =
    deudas.length > 0 && saldos[ultima.id] < 0
      ? ultima.id === usuaria.id
        ? 'te toca pagarlo a ti'
        : `le toca a ${ultima.nombre}`
      : null

  const cerrar = () => {
    setEditando(null)
    if (state?.nuevo) navigate('.', { replace: true, state: null }) // que no vuelva a salir al recargar
  }
  const alTerminar = () => {
    cerrar()
    recargar()
  }
  const guardar = (id) => async (body) => {
    await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    alTerminar()
  }
  const borrar = async (id) => {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    alTerminar()
  }
  return (
    <section className="apartado" aria-label="Gastos">
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      {gastos.length > 0 && (
        <Resumen total={total} miParte={mi_parte} saldo={saldos[usuaria.id] ?? 0} leToca={leToca} />
      )}
      {editando?.nuevo ? (
        <div ref={state?.nuevo ? aLaVista : undefined}>
          <FormularioGasto
            propuesta={{ entre: viaje.participantes.map(({ id }) => id), ...editando.nuevo }}
            personas={gente}
            monedas={monedas}
            onGuardar={guardar()}
            onCancelar={cerrar}
          />
        </div>
      ) : (
        <button type="button" onClick={() => setEditando({ nuevo: {} })}>
          <Icono nombre="mas" />
          Añadir gasto
        </button>
      )}
      {!editando && <Puertas viaje={viaje} secciones={gastos.length > 0 ? DE_GASTOS : { conversor: DE_GASTOS.conversor }} />}
      {sinApuntar.length > 0 && !editando && (
        <details className="sin-apuntar">
          <summary>
            <Icono nombre="billete" />
            {sinApuntar.length === 1 ? '1 reserva sin apuntar' : `${sinApuntar.length} reservas sin apuntar`}
          </summary>
          <ul>
            {sinApuntar.map((reserva) => (
              <li key={reserva.reserva_id}>
                <button type="button" className="secundario" onClick={() => setEditando({ nuevo: reserva })}>
                  <span>{reserva.concepto}</span>
                  <strong>{enEuros(reserva.centimos)}</strong>
                  <Icono nombre="mas" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {gastos.length === 0 && !editando && (
        <Vacio icono="moneda">Apunta lo que pague cada cual y aquí saldrá quién debe a quién.</Vacio>
      )}
      {gastos.length > 0 && (
        <>
          <h2>Lo que se ha pagado</h2>
          <ul className="gastos">
            {gastos.map((gasto) => {
              if (gasto.es_pago) {
                const quienes = `${nombre(gasto.pagado_por)} → ${nombre(gasto.entre[0])}`
                return editando?.id === gasto.id ? (
                  <li key={gasto.id} className="editando">
                    <FormularioPago
                      pago={gasto}
                      quienes={quienes}
                      onGuardar={guardar(`pagos/${gasto.id}`)}
                      onBorrar={() => borrar(gasto.id)}
                      onCancelar={() => setEditando(null)}
                    />
                  </li>
                ) : (
                  <Pago key={gasto.id} pago={gasto} quienes={quienes} onEditar={() => setEditando({ id: gasto.id })} />
                )
              }
              if (editando?.id === gasto.id) {
                return (
                  <li key={gasto.id} className="editando">
                    <FormularioGasto
                      gasto={gasto}
                      personas={personasDe(gasto)}
                      monedas={monedas}
                      onGuardar={guardar(gasto.id)}
                      onBorrar={() => borrar(gasto.id)}
                      onCancelar={() => setEditando(null)}
                    />
                  </li>
                )
              }
              return (
                <li key={gasto.id} data-categoria={gasto.categoria}>
                  <button type="button" onClick={() => setEditando({ id: gasto.id })}>
                    <span className="loseta-icono">
                      <Icono nombre={CATEGORIAS[gasto.categoria].icono} />
                    </span>
                    <span className="que">
                      {gasto.concepto}
                      <small>
                        {gasto.pagado_por === usuaria.id ? 'Pagaste tú' : `Pagó ${nombre(gasto.pagado_por)}`} ·{' '}
                        {diaCorto(gasto.fecha)}
                      </small>
                    </span>
                    <strong>
                      {enEuros(gasto.centimos)}
                      {gasto.moneda && <small>{enMoneda(gasto.importe, gasto.moneda)}</small>}
                    </strong>
                    <span className="solo-lector">Editar</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export default Gastos
