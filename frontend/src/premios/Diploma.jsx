import { useEffect, useRef, useState } from 'react'
import Icono from '../components/Icono.jsx'
import { rango } from '../viajes/fechas.js'
import { ALTO, ANCHO, cargarLetras, pintarDiploma } from './diploma.js'

const lista = new Intl.ListFormat('es')

// El diploma en grande, para verlo y compartirlo. Si el navegador no comparte imágenes, se descarga.
function Diploma({ premio, ganan, votos, viaje, onCerrar }) {
  const dialogo = useRef(null)
  const lienzo = useRef(null)
  const [imagen, setImagen] = useState(null)
  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])
  useEffect(() => {
    let cancelado = false
    cargarLetras().then(() => {
      if (cancelado) return
      pintarDiploma(lienzo.current, { premio, ganan, viaje, fechas: rango(viaje.fecha_inicio, viaje.fecha_fin) })
      // Se prepara ya: al pulsar «Compartir» no se puede hacer esperar al navegador
      lienzo.current.toBlob((blob) => {
        if (blob && !cancelado) setImagen(new File([blob], `premio-${premio.id}.png`, { type: 'image/png' }))
      }, 'image/png')
    })
    return () => {
      cancelado = true
    }
  }, [premio, ganan, viaje])

  const seComparte = Boolean(imagen && navigator.canShare?.({ files: [imagen] }))
  function sacar() {
    if (seComparte) {
      navigator.share({ files: [imagen] }).catch(() => {}) // se ha cancelado
      return
    }
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(imagen)
    enlace.download = imagen.name
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
  }

  return (
    <dialog ref={dialogo} className="diploma" aria-label={premio.nombre} onClose={onCerrar}>
      <canvas
        ref={lienzo}
        width={ANCHO}
        height={ALTO}
        role="img"
        aria-label={`Diploma: ${premio.nombre}, para ${lista.format(ganan.map(({ nombre }) => nombre))}. ${premio.motivo}.`}
      />
      <p>
        {votos} {votos === 1 ? 'voto' : 'votos'}
        {ganan.length > 1 && ' por cabeza: empate'}
      </p>
      <div className="acciones">
        <button type="button" className="secundario" onClick={() => dialogo.current.close()}>
          Cerrar
        </button>
        <button type="button" disabled={!imagen} onClick={sacar}>
          <Icono nombre="compartir" />
          {seComparte ? 'Compartir' : 'Descargar'}
        </button>
      </div>
    </dialog>
  )
}

export default Diploma
