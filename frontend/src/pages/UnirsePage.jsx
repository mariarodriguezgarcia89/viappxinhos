import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Cabecera from '../components/Cabecera.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { useEnvio } from '../viajes/useEnvio.js'

// Se llega con el enlace de invitación (código ya puesto) o desde el inicio para escribirlo.
function UnirsePage() {
  const { pedir } = useAuth()
  const navigate = useNavigate()
  const { codigo: delEnlace } = useParams()
  const [codigo, setCodigo] = useState(delEnlace ?? '')
  const { enviando, error, campos, enviar } = useEnvio(async () => {
    const { viaje } = await pedir('/viajes/unirse', { method: 'POST', body: { codigo } })
    navigate(`/viajes/${viaje.id}`, { replace: true })
  })

  return (
    <section>
      <Cabecera titulo={delEnlace ? 'Tienes una invitación' : 'Unirme a un viaje'} />
      <p className="dato">
        <Icono nombre="billete" />
        {delEnlace
          ? 'Únete para ver y editar el viaje con el resto del grupo.'
          : 'Escribe el código que te ha pasado quien creó el viaje.'}
      </p>
      <form onSubmit={enviar}>
        <CampoFormulario
          id="codigo"
          etiqueta="Código de invitación"
          valor={codigo}
          onChange={setCodigo}
          error={campos.codigo}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={30}
        />
        {error && !campos.codigo && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Unirme al viaje'}
        </button>
      </form>
    </section>
  )
}

export default UnirsePage
