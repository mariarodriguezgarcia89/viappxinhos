import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { buscarCiudad } from '../mapa/buscar.js'
import Morosos from './Morosos.jsx'
import FormularioGasto from './FormularioGasto.jsx'
import { CATEGORIAS } from './categorias.js'
import { monedaDelPais } from './cambio.js'
import Conversor from './Conversor.jsx'
import { enEuros, enMoneda, euros } from './dinero.js'
import { diaCorto, fechaDeHoy } from './fechas.js'
import { quienEs } from './personas.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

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

function Deuda({ deuda, yo, nombre, onPagar }) {
  const { enviando, error, enviar } = useEnvio(onPagar)
  const cantidad = enEuros(deuda.centimos)
  const quien = deuda.de === yo ? 'Tú' : nombre(deuda.de)
  const aQuien = deuda.a === yo ? 'Tú' : nombre(deuda.a)
  return (
    <li>
      <p>
        <strong>{quien}</strong>
        <Icono nombre="adelante" />
        <span className="solo-lector"> {deuda.de === yo ? 'debes' : 'debe'} a </span>
        <strong>{aQuien}</strong>
        <span className="cantidad">{cantidad}</span>
      </p>
      <BotonConfirmar
        pregunta={`¿Está hecho el pago de ${cantidad}? La app solo lo apunta, no mueve dinero.`}
        confirmar="Sí, pagado"
        claseConfirmar=""
        disabled={enviando}
        onConfirmar={enviar}
      >
        Marcar como pagado
      </BotonConfirmar>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </li>
  )
}

function Pago({ pago, nombre, onBorrar }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  return (
    <li className="pago">
      <span className="loseta-icono">
        <Icono nombre="cambiar" />
      </span>
      <span className="que">
        {nombre(pago.pagado_por)} → {nombre(pago.entre[0])}
        <small>Pago · {diaCorto(pago.fecha)}</small>
      </span>
      <strong>{enEuros(pago.centimos)}</strong>
      <BotonConfirmar
        icono="papelera"
        pregunta="¿Borrar este pago? La deuda volverá a salir."
        confirmar="Sí, borrar"
        disabled={enviando}
        onConfirmar={enviar}
      >
        Borrar pago
      </BotonConfirmar>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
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

// La moneda del destino, o null si es el euro o no se sabe.
function useMonedaDelViaje({ destino }) {
  const [moneda, setMoneda] = useState(null)
  useEffect(() => {
    let cancelado = false
    buscarCiudad(destino)
      .then((ciudad) => !cancelado && setMoneda(monedaDelPais(ciudad?.pais)))
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [destino])
  return moneda
}

function Gastos({ viaje }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/gastos`
  const { datos, error, recargar } = useDatos(ruta)
  const sinApuntar = useReservasSinApuntar(viaje, datos?.gastos ?? [])
  const delViaje = useMonedaDelViaje(viaje)
  // null: ninguno · { nuevo: propuesta } · { id } del que se edita
  const [editando, setEditando] = useState(null)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { gastos, total, mi_parte, saldos, deudas } = datos
  const monedas = [...new Set([delViaje, ...gastos.map(({ moneda }) => moneda)])].filter(Boolean)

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

  const alTerminar = () => {
    setEditando(null)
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
  const pagar = async (deuda) => {
    await pedir(`${ruta}/pagos`, { method: 'POST', body: { ...deuda, fecha: fechaDeHoy() } })
    recargar()
  }

  return (
    <section className="apartado" aria-label="Gastos">
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      {gastos.length > 0 && (
        <Resumen total={total} miParte={mi_parte} saldo={saldos[usuaria.id] ?? 0} leToca={leToca} />
      )}
      {editando?.nuevo ? (
        <FormularioGasto
          propuesta={{ entre: viaje.participantes.map(({ id }) => id), ...editando.nuevo }}
          personas={gente}
          monedas={monedas}
          onGuardar={guardar()}
          onCancelar={() => setEditando(null)}
        />
      ) : (
        <button type="button" onClick={() => setEditando({ nuevo: {} })}>
          <Icono nombre="mas" />
          Añadir gasto
        </button>
      )}
      {!editando && <Conversor monedas={monedas} onApuntar={(nuevo) => setEditando({ nuevo })} />}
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
      {deudas.length > 0 && <Morosos viaje={viaje} saldos={saldos} yo={usuaria.id} />}
      {deudas.length > 0 && (
        <>
          <h2>Para quedar en paz</h2>
          <ul className="tarjeta deudas">
            {deudas.map((deuda) => (
              <Deuda
                key={`${deuda.de}-${deuda.a}-${deuda.centimos}`}
                deuda={deuda}
                yo={usuaria.id}
                nombre={nombre}
                onPagar={() => pagar(deuda)}
              />
            ))}
          </ul>
        </>
      )}
      {gastos.length > 0 && (
        <>
          <h2>Gastos</h2>
          <ul className="gastos">
            {gastos.map((gasto) => {
              if (gasto.es_pago) {
                return <Pago key={gasto.id} pago={gasto} nombre={nombre} onBorrar={() => borrar(gasto.id)} />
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
