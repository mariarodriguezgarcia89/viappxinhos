import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import FormularioViaje from '../viajes/FormularioViaje.jsx'

function NuevoViajePage() {
  const { pedir } = useAuth()
  const navigate = useNavigate()

  async function crear(body) {
    const { viaje } = await pedir('/viajes', { method: 'POST', body })
    navigate(`/viajes/${viaje.id}`, { replace: true })
  }

  return (
    <section>
      <h1>Nuevo viaje</h1>
      <FormularioViaje boton="Crear viaje" onGuardar={crear} onCancelar={() => navigate('/')} />
    </section>
  )
}

export default NuevoViajePage
