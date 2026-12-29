import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Cabecera from '../components/Cabecera.jsx'
import { guardarFoto } from '../fotos/propias.js'
import FormularioViaje from '../viajes/FormularioViaje.jsx'

function NuevoViajePage() {
  const { pedir } = useAuth()
  const navigate = useNavigate()

  // Una foto propia se guarda dentro del viaje, así que va después de crearlo
  async function crear({ foto, ...datos }) {
    const propia = foto?.blob ? foto : null
    const { viaje } = await pedir('/viajes', { method: 'POST', body: { ...datos, foto: propia ? null : foto } })
    if (propia) {
      try {
        const subida = await guardarFoto(pedir, viaje.id, propia)
        await pedir(`/viajes/${viaje.id}`, { method: 'PUT', body: { ...datos, foto: subida } })
      } catch {
        // El viaje ya está creado: la foto se puede volver a poner desde «Editar viaje»
      }
    }
    navigate(`/viajes/${viaje.id}`, { replace: true })
  }

  return (
    <section>
      <Cabecera titulo="Nuevo viaje" />
      <FormularioViaje boton="Crear viaje" onGuardar={crear} onCancelar={() => navigate('/')} />
    </section>
  )
}

export default NuevoViajePage
