import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { traerFoto } from '../album/useImagen.js'
import { sacar, seComparte } from '../compartir.js'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import { cargarLetras } from '../dibujo/papel.js'
import { ALTO, ANCHO, FRASES, cargarDibujos, ciudadDe, pintarPostal } from '../recuerdo/postal.js'
import { hacerResumen } from '../recuerdo/resumen.js'
import Seccion from '../viajes/Seccion.jsx'

// 'Año nuevo en Nápoles' → 'ano-nuevo-en-napoles', para el nombre del archivo
const deArchivo = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'viaje'

function Recuerdo({ viaje }) {
  const { pedir } = useAuth()
  const decorado = useRef(null)
  const lienzo = useRef(null)
  const dibujos = useRef(null)
  const [cual, setCual] = useState(0)
  const [postal, setPostal] = useState(null)
  const [pdf, setPdf] = useState({}) // { va } mientras se hace · { archivo, faltan } · { error }
  const frase = FRASES[cual]

  useEffect(() => {
    let cancelado = false
    dibujos.current ??= Promise.all([cargarDibujos(decorado.current.querySelector('svg')), cargarLetras()])
    dibujos.current
      .then(([cargados]) => {
        if (cancelado) return
        pintarPostal(lienzo.current, { viaje, frase, ...cargados })
        // Se prepara ya: al pulsar «Compartir» no se puede hacer esperar al navegador
        lienzo.current.toBlob((blob) => {
          if (blob && !cancelado) setPostal(new File([blob], `postal-${deArchivo(viaje.nombre)}.png`, { type: 'image/png' }))
        }, 'image/png')
      })
      .catch(() => {
        dibujos.current = null
      })
    return () => {
      cancelado = true
    }
  }, [viaje, frase])

  function otraFrase() {
    setPostal(null)
    setPdf({}) // la postal es su portada
    setCual((cual + 1) % FRASES.length)
  }

  async function preparar() {
    setPdf({ va: 0 })
    try {
      const base = `/viajes/${viaje.id}`
      const [{ actividades }, { transportes }, { fotos }, { total }, { premios }] = await Promise.all(
        ['actividades', 'transportes', 'album', 'gastos', 'premios'].map((lista) => pedir(`${base}/${lista}`)),
      )
      const { pdf: blob, faltan } = await hacerResumen({
        viaje,
        postal: lienzo.current,
        actividades,
        transportes,
        fotos,
        total,
        premios,
        traer: ({ id }) => traerFoto(pedir, `${base}/album/${id}`),
        alPasar: (va) => setPdf({ va }),
      })
      setPdf({ archivo: new File([blob], `${deArchivo(viaje.nombre)}.pdf`, { type: 'application/pdf' }), faltan })
    } catch (err) {
      console.error(err)
      setPdf({ error: 'No se ha podido hacer el PDF. Comprueba la conexión e inténtalo de nuevo.' })
    }
  }

  const haciendo = pdf.va !== undefined
  return (
    <div className="recuerdo">
      <div hidden ref={decorado}>
        <Paisaje id={viaje.id} />
      </div>
      <canvas ref={lienzo} width={ANCHO} height={ALTO} role="img" aria-label={`Postal: ${frase} ${ciudadDe(viaje.destino)}, con todo el grupo.`} />
      <div className="botones">
        <button type="button" disabled={!postal} onClick={() => sacar(postal)}>
          <Icono nombre="compartir" />
          {seComparte(postal) ? 'Compartir' : 'Descargar'}
        </button>
        <button type="button" className="secundario" disabled={haciendo} onClick={otraFrase}>
          <Icono nombre="cambiar" />
          Otra frase
        </button>
      </div>
      <section className="tarjeta" aria-labelledby="recuerdo-pdf">
        <h2 id="recuerdo-pdf">El viaje en PDF</h2>
        <p className="suave">Los días, las fotos, los premios y lo que ha costado.</p>
        {haciendo && <progress value={pdf.va} aria-label="Preparando el PDF" />}
        {pdf.error && (
          <p role="alert" className="error">
            {pdf.error}
          </p>
        )}
        {pdf.faltan > 0 && (
          <p role="status">{pdf.faltan === 1 ? 'Falta una foto que no se ha podido cargar.' : `Faltan ${pdf.faltan} fotos que no se han podido cargar.`}</p>
        )}
        {pdf.archivo ? (
          <button type="button" onClick={() => sacar(pdf.archivo)}>
            <Icono nombre="compartir" />
            {seComparte(pdf.archivo) ? 'Compartir PDF' : 'Descargar PDF'}
          </button>
        ) : (
          <button type="button" className="secundario" disabled={haciendo || !postal} onClick={preparar}>
            <Icono nombre="billete" />
            {haciendo ? 'Preparando…' : 'Preparar PDF'}
          </button>
        )}
      </section>
    </div>
  )
}

const RecuerdoPage = () => <Seccion id="recuerdo" titulo="Recuerdo" Contenido={Recuerdo} />

export default RecuerdoPage
