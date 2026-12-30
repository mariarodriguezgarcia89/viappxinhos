import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Vacio from '../components/Vacio.jsx'
import Conversor from '../viajes/Conversor.jsx'
import Cuentas from '../viajes/Cuentas.jsx'
import Morosos from '../viajes/Morosos.jsx'
import Seccion from '../viajes/Seccion.jsx'
import { rinconDeMorosos } from '../viajes/morosos.js'
import { useDatos } from '../viajes/useDatos.js'
import { useMonedas } from '../viajes/useMonedas.js'

function Rincon({ viaje }) {
  const { usuaria } = useAuth()
  const { datos, error, recargar } = useDatos(`/viajes/${viaje.id}/gastos`)
  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  if (rinconDeMorosos(viaje.participantes, datos.saldos).morosos.length === 0) {
    return <Vacio icono="arana">Aquí no debe nadie. De momento.</Vacio>
  }
  return <Morosos viaje={viaje} saldos={datos.saldos} yo={usuaria.id} />
}

// Apuntar lo convertido lleva de vuelta a Gastos, con el formulario ya relleno
function Cambio({ viaje }) {
  const navigate = useNavigate()
  const ruta = `/viajes/${viaje.id}/gastos`
  const monedas = useMonedas(viaje, useDatos(ruta).datos?.gastos)
  return <Conversor monedas={monedas} onApuntar={(nuevo) => navigate(ruta, { replace: true, state: { nuevo } })} />
}

export const CuentasPage = () => <Seccion apartado="gastos" id="cuentas" titulo="Para quedar en paz" Contenido={Cuentas} />
export const MorososPage = () => <Seccion apartado="gastos" id="morosos" titulo="Rincón de la morosidad" Contenido={Rincon} />
export const ConversorPage = () => <Seccion apartado="gastos" id="conversor" titulo="Conversor" Contenido={Cambio} />
