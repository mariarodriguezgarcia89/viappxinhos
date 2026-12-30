import { useState } from 'react'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { aEuros, deEuros, useCambio } from './cambio.js'
import { enMoneda, leerImporte, paraEscribir } from './dinero.js'
import ElegirMoneda from './ElegirMoneda.jsx'
import { diaCorto } from './fechas.js'

// Se escribe en cualquiera de los dos lados y el otro se calcula solo.
function Conversor({ monedas, onApuntar }) {
  const [elegida, setElegida] = useState(null)
  const moneda = elegida ?? monedas[0] ?? 'USD'
  const [escrito, setEscrito] = useState({ enEuros: false, texto: '' })
  const { cambio, fecha, buscando } = useCambio(moneda)

  const cantidad = leerImporte(escrito.texto)
  const convertir = escrito.enEuros ? deEuros : aEuros
  const otro = cantidad && cambio ? paraEscribir(convertir(cantidad, cambio)) : ''
  const lado = (enEuros) => ({
    valor: escrito.enEuros === enEuros ? escrito.texto : otro,
    onChange: (texto) => setEscrito({ enEuros, texto }),
    inputMode: 'decimal',
    placeholder: '0,00',
    maxLength: 16,
    autoComplete: 'off',
  })
  const importe = escrito.enEuros ? leerImporte(otro) : cantidad

  return (
    <details className="tarjeta conversor">
      <summary>
        <Icono nombre="cambiar" />
        Conversor de monedas
      </summary>
      <ElegirMoneda id="conversor-moneda" valor={moneda} onChange={setElegida} primero={monedas} conEuros={false} />
      <div className="conversor-lados">
        <CampoFormulario id="conversor-otra" etiqueta={moneda} {...lado(false)} />
        <span aria-hidden="true">=</span>
        <CampoFormulario id="conversor-euros" etiqueta="Euros" {...lado(true)} />
      </div>
      <p className="suave" role="status">
        {buscando && 'Buscando el cambio…'}
        {!buscando && !cambio && 'Ahora mismo no se puede saber el cambio. Prueba cuando tengas conexión.'}
        {cambio && `1 € = ${enMoneda(deEuros(100, cambio), moneda)}, cambio del ${diaCorto(fecha)}.`}
      </p>
      {importe > 0 && cambio && (
        <button type="button" className="secundario" onClick={() => onApuntar({ importe, moneda })}>
          <Icono nombre="mas" />
          Apuntarlo como gasto
        </button>
      )}
    </details>
  )
}

export default Conversor
