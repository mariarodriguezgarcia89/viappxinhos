import BotonConfirmar from '../components/BotonConfirmar.jsx'
import Icono from '../components/Icono.jsx'
import { diaCorto, diasHasta, plazo } from './fechas.js'
import { useEnvio } from './useEnvio.js'

const DIAS_DE_AVISO = 7 // los mismos que en la API

// Último día para cancelar gratis, en la tarjeta de una reserva. Cuando se acerca, destaca y deja
// decir que os la quedáis.
function PlazoCancelar({ reserva, onMantener }) {
  const { enviando, error, enviar } = useEnvio(onMantener)
  if (!reserva.cancelar_hasta) return null
  const dias = diasHasta(reserva.cancelar_hasta)
  const urge = dias >= 0 && dias <= DIAS_DE_AVISO && !reserva.se_mantiene
  return (
    <div className="plazo" data-urge={urge}>
      <p>
        <Icono nombre={reserva.se_mantiene ? 'hecho' : 'reloj'} />
        <span>
          {reserva.se_mantiene && <strong>Os la quedáis. </strong>}
          {dias < 0 ? (
            `Se podía cancelar gratis hasta el ${diaCorto(reserva.cancelar_hasta)}`
          ) : urge ? (
            <>
              Cancelar gratis: <strong>{plazo(reserva.cancelar_hasta)}</strong>
            </>
          ) : (
            `Cancelar gratis hasta el ${diaCorto(reserva.cancelar_hasta)}`
          )}
        </span>
      </p>
      {urge && (
        <BotonConfirmar
          pregunta="Se dejará de recordar a todo el grupo. La app no cancela ni confirma nada en la web de la reserva."
          confirmar="Sí, nos la quedamos"
          claseConfirmar=""
          disabled={enviando}
          onConfirmar={enviar}
        >
          Nos la quedamos
        </BotonConfirmar>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  )
}

export default PlazoCancelar
