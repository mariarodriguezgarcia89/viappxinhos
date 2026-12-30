import CampoFormulario from '../components/CampoFormulario.jsx'
import { nombreMoneda, ordenarMonedas } from './cambio.js'

// 'primero' son las del viaje, que salen arriba. 'conEuros', si también se puede elegir el euro.
function ElegirMoneda({ id, valor, onChange, primero, conEuros = true, error }) {
  const { propias, resto } = ordenarMonedas([...primero, valor])
  const opcion = (moneda) => (
    <option key={moneda} value={moneda}>
      {nombreMoneda(moneda)} ({moneda})
    </option>
  )
  return (
    <CampoFormulario id={id} etiqueta="Moneda" como="select" valor={valor} onChange={onChange} error={error}>
      {conEuros && opcion('EUR')}
      {propias.map(opcion)}
      <optgroup label="Otras">{resto.map(opcion)}</optgroup>
    </CampoFormulario>
  )
}

export default ElegirMoneda
