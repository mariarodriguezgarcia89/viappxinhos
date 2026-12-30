import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { leer } from '../conexion/guardado.js'
import { abrirPdf } from '../pdf.js'
import Icono from './Icono.jsx'

const MAXIMO_PAGINAS = 20
const ANCHO_PAGINA = 1600 // de sobra para que un lector lea el QR, también al ampliar

async function pintar(blob, hueco, seguir) {
  const { tarea } = await abrirPdf(blob)
  try {
    const pdf = await tarea.promise
    for (let n = 1; n <= Math.min(pdf.numPages, MAXIMO_PAGINAS) && seguir(); n++) {
      const pagina = await pdf.getPage(n)
      const viewport = pagina.getViewport({ scale: ANCHO_PAGINA / pagina.getViewport({ scale: 1 }).width })
      const lienzo = document.createElement('canvas')
      lienzo.width = viewport.width
      lienzo.height = viewport.height
      lienzo.setAttribute('role', 'img')
      lienzo.setAttribute('aria-label', `Página ${n} de ${pdf.numPages}`)
      await pagina.render({ canvas: lienzo, canvasContext: lienzo.getContext('2d'), viewport }).promise
      if (seguir()) hueco.append(lienzo)
    }
  } finally {
    tarea.destroy()
  }
}

// Mientras se enseña un QR, que no se apague la pantalla
function usePantallaEncendida() {
  useEffect(() => {
    const permiso = navigator.wakeLock?.request('screen').catch(() => null)
    return () => permiso?.then((bloqueo) => bloqueo?.release())
  }, [])
}

// Un PDF o una foto a pantalla completa, dentro de la app. Tocarlo lo amplía. Va también sin conexión.
function Visor({ titulo, ruta, onCerrar, children }) {
  const { pedir } = useAuth()
  const dialogo = useRef(null)
  const hueco = useRef(null)
  const [archivo, setArchivo] = useState(null)
  const [estado, setEstado] = useState({ cargando: true, error: '' })
  const [ampliado, setAmpliado] = useState(false)
  usePantallaEncendida()

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])
  useEffect(() => {
    let cancelado = false
    let url
    const hoja = hueco.current
    async function cargar() {
      try {
        const blob = (await leer(ruta))?.valor ?? (await pedir(ruta, { comoBlob: true }))
        if (cancelado) return
        const esPdf = blob.type === 'application/pdf'
        setArchivo(new File([blob], `${titulo.replace(/[\\/:*?"<>|]/g, ' ')}.${esPdf ? 'pdf' : 'jpg'}`, { type: blob.type }))
        if (esPdf) {
          await pintar(blob, hoja, () => !cancelado).catch((err) => {
            throw new Error(
              err?.name === 'PasswordException'
                ? 'Este PDF tiene contraseña. Ábrelo con el botón de abajo.'
                : 'No se puede enseñar aquí. Ábrelo con el botón de abajo.',
              { cause: err },
            )
          })
        } else {
          const foto = new Image()
          url = URL.createObjectURL(blob)
          foto.src = url
          foto.alt = titulo
          hoja.append(foto)
        }
        if (!cancelado) setEstado({ cargando: false, error: '' })
      } catch (err) {
        if (!cancelado) setEstado({ cargando: false, error: err.message })
      }
    }
    cargar()
    return () => {
      cancelado = true
      hoja.replaceChildren()
      if (url) URL.revokeObjectURL(url)
    }
  }, [pedir, ruta, titulo])

  const seComparte = Boolean(archivo && navigator.canShare?.({ files: [archivo] }))
  function sacar() {
    if (seComparte) {
      navigator.share({ files: [archivo] }).catch(() => {}) // se ha cancelado
      return
    }
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(archivo)
    enlace.download = archivo.name
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
  }

  return (
    <dialog ref={dialogo} className="visor" aria-label={titulo} onClose={onCerrar}>
      <header>
        <h2>{titulo}</h2>
        <button
          type="button"
          className="secundario solo-icono"
          disabled={!archivo}
          onClick={() => setAmpliado(!ampliado)}
          aria-label="Ampliar"
          aria-pressed={ampliado}
        >
          <Icono nombre="lupa" />
        </button>
        <button type="button" className="secundario solo-icono" onClick={() => dialogo.current.close()} aria-label="Cerrar">
          <Icono nombre="cerrar" />
        </button>
      </header>
      <div className="visor-hoja" data-ampliado={ampliado || undefined}>
        {estado.cargando && <p role="status">Abriendo…</p>}
        {estado.error && (
          <p role="alert" className="error">
            {estado.error}
          </p>
        )}
        <div ref={hueco} onClick={() => setAmpliado(!ampliado)} />
      </div>
      <div className="acciones">
        {children}
        <button type="button" disabled={!archivo} onClick={sacar}>
          <Icono nombre="compartir" />
          {seComparte ? 'Compartir o abrir' : 'Descargar'}
        </button>
      </div>
    </dialog>
  )
}

export default Visor
