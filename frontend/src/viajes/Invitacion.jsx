import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import Icono from '../components/Icono.jsx'
import { useEnvio } from './useEnvio.js'

// Solo la ve quien creó el viaje.
function Invitacion({ viaje }) {
  const { pedir } = useAuth()
  const [codigo, setCodigo] = useState(viaje.codigo_invitacion)
  const [aviso, setAviso] = useState('')
  const enlace = `${window.location.origin}/unirse/${codigo}`

  const cambio = useEnvio(async () => {
    setAviso('')
    const datos = await pedir(`/viajes/${viaje.id}/codigo`, { method: 'POST' })
    setCodigo(datos.codigo_invitacion)
    setAviso('Código nuevo listo. El anterior ya no sirve.')
  })

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace)
      setAviso('Enlace copiado')
    } catch {
      setAviso(`No se ha podido copiar. El enlace es ${enlace}`)
    }
  }

  // Cerrar el menú de compartir también lanza un error: no hay nada que avisar.
  const compartir = () =>
    navigator.share({ title: viaje.nombre, text: `Únete a «${viaje.nombre}» en viAppxiños`, url: enlace }).catch(() => {})

  return (
    <div className="tarjeta invitacion">
      <header>
        <span className="loseta-icono">
          <Icono nombre="billete" />
        </span>
        <h3>Invitar</h3>
      </header>
      <p>Comparte el enlace o dicta este código:</p>
      <p className="codigo">{codigo}</p>
      <div className="botones">
        {navigator.share && (
          <button type="button" onClick={compartir}>
            <Icono nombre="compartir" />
            Compartir
          </button>
        )}
        <button type="button" className={navigator.share ? 'secundario' : undefined} onClick={copiar}>
          <Icono nombre="copiar" />
          Copiar enlace
        </button>
      </div>
      <BotonConfirmar
        pregunta="El código y el enlace actuales dejarán de funcionar. Quien ya está en el viaje, sigue dentro."
        confirmar="Cambiar código"
        disabled={cambio.enviando}
        onConfirmar={cambio.enviar}
      >
        Cambiar código
      </BotonConfirmar>
      <p role="status" className="suave">
        {aviso}
      </p>
      {cambio.error && (
        <p role="alert" className="error">
          {cambio.error}
        </p>
      )}
    </div>
  )
}

export default Invitacion
