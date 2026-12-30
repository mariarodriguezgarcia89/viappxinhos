import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'

// Las propias se piden con la sesión, así que no valen como dirección de <img>. Se guardan mientras
// la app está abierta.
const cargadas = new Map()

function useDireccion(foto, ruta) {
  const { pedir } = useAuth()
  const id = foto?.id
  const [, setListas] = useState(0)
  useEffect(() => {
    if (!id || cargadas.has(id)) return
    let cancelado = false
    pedir(ruta, { comoBlob: true })
      .then((blob) => {
        if (!cargadas.has(id)) cargadas.set(id, URL.createObjectURL(blob))
        if (!cancelado) setListas((n) => n + 1)
      })
      .catch(() => {}) // se queda el dibujo
    return () => {
      cancelado = true
    }
  }, [id, ruta, pedir])
  return foto?.url ?? cargadas.get(id)
}

// Foto que llena su hueco. Mientras no la haya, o si falla, se ve 'children'. Va sin texto
// alternativo porque al lado está siempre el nombre. Las licencias de Wikimedia piden citar la autoría:
// se puede quitar solo donde la foto se repite y ya se cita en otra pantalla.
function Foto({ foto, viajeId, ruta = `/viajes/${viajeId}/fotos/${foto?.id}`, conCredito = true, children }) {
  const direccion = useDireccion(foto, ruta)
  const [rota, setRota] = useState(null)
  if (!direccion || rota === direccion) return children ?? null
  const credito = foto.pagina && [foto.licencia, foto.autor].filter(Boolean).join(' · ')
  return (
    <>
      <img
        className="foto"
        src={direccion}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setRota(direccion)}
      />
      {credito && conCredito && (
        <details className="credito">
          <summary aria-label="De quién es la foto">i</summary>
          <a href={foto.pagina} target="_blank" rel="noopener noreferrer">
            {credito}
          </a>
        </details>
      )}
    </>
  )
}

export default Foto
