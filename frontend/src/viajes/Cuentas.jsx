import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { enEuros } from './dinero.js'
import { fechaDeHoy } from './fechas.js'
import { quienEs } from './personas.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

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

// Quién tiene que pagar a quién para que nadie deba nada.
function Cuentas({ viaje }) {
  const { pedir, usuaria } = useAuth()
  const ruta = `/viajes/${viaje.id}/gastos`
  const { datos, error, recargar } = useDatos(ruta)
  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { deudas } = datos
  if (deudas.length === 0) return <Vacio icono="hecho">Estáis en paz: nadie debe nada.</Vacio>
  return (
    <ul className="tarjeta deudas">
      {deudas.map((deuda) => (
        <Deuda
          key={`${deuda.de}-${deuda.a}-${deuda.centimos}`}
          deuda={deuda}
          yo={usuaria.id}
          nombre={(id) => quienEs(viaje, id)?.nombre ?? 'Alguien que ya no está'}
          onPagar={async () => {
            await pedir(`${ruta}/pagos`, { method: 'POST', body: { ...deuda, fecha: fechaDeHoy() } })
            recargar()
          }}
        />
      ))}
    </ul>
  )
}

export default Cuentas
