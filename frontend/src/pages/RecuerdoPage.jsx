import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import Mini from '../album/Mini.jsx'
import { traerFoto } from '../album/useImagen.js'
import { sacar, seComparte } from '../compartir.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Paisaje from '../dibujo/Paisaje.jsx'
import { hacerAlbum } from '../recuerdo/album.js'
import { comoImagen, deNoche } from '../recuerdo/escenas.js'
import { carta, ciudadDe, quienMasDebe } from '../recuerdo/frases.js'
import { pintarCara, pintarDorso } from '../recuerdo/postal.js'
import { cargarRecortes } from '../recuerdo/recortes.js'
import { hacerRevista } from '../recuerdo/revista.js'
import Seccion from '../viajes/Seccion.jsx'
import { useDatos } from '../viajes/useDatos.js'

const LARGO_CARTA = 600
const LARGO_DESPEDIDA = 60
const DIBUJO = 'dibujo'

// 'Año nuevo en Nápoles' → 'ano-nuevo-en-napoles', para el nombre del archivo
const deArchivo = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'viaje'

const aArchivo = (lienzo, nombre) =>
  new Promise((listo, falla) => {
    lienzo.toBlob((blob) => (blob ? listo(new File([blob], nombre, { type: 'image/jpeg' })) : falla(new Error('vacío'))), 'image/jpeg', 0.92)
  })

// Lo retocado se conserva mientras no se cierre la app
const AJUSTES = { foto: null, conGrupo: true, deudas: true, version: 0, escrita: null }
const claveDe = (viaje) => `viappxinhos.postal.${viaje.id}`
const recordados = (viaje) => {
  try {
    return { ...AJUSTES, ...JSON.parse(sessionStorage.getItem(claveDe(viaje))) }
  } catch {
    return AJUSTES
  }
}

function Interruptor({ activo, onCambio, children }) {
  return (
    <button type="button" role="switch" aria-checked={activo} className="fila" onClick={() => onCambio(!activo)}>
      {children}
      <span className="interruptor" aria-hidden="true" />
    </button>
  )
}

// Un PDF que se prepara al pedirlo. 'hacer' recibe { version, alPasar } y da { pdf, faltan }.
function EnPdf({ titulo, texto, icono, archivo: nombre, hacer }) {
  const [version, setVersion] = useState(0)
  const [pdf, setPdf] = useState({}) // { va } mientras se hace · { archivo, faltan } · { error }
  const haciendo = pdf.va !== undefined

  async function preparar(cual) {
    setVersion(cual)
    setPdf({ va: 0 })
    try {
      const { pdf: blob, faltan } = await hacer({ version: cual, alPasar: (va) => setPdf({ va }) })
      setPdf({ archivo: new File([blob], nombre, { type: 'application/pdf' }), faltan })
    } catch (err) {
      console.error(err)
      setPdf({ error: 'No se ha podido hacer. Comprueba la conexión e inténtalo de nuevo.' })
    }
  }

  return (
    <section className="tarjeta recuerdo-pdf" aria-label={titulo}>
      <Icono nombre={icono} />
      <div>
        <h2>{titulo}</h2>
        <p className="suave">{texto}</p>
      </div>
      {haciendo && <progress value={pdf.va} aria-label={`Preparando: ${titulo}`} />}
      {pdf.error && (
        <p role="alert" className="error">
          {pdf.error}
        </p>
      )}
      {pdf.faltan > 0 && (
        <p role="status">{pdf.faltan === 1 ? 'Falta una foto que no se ha podido cargar.' : `Faltan ${pdf.faltan} fotos que no se han podido cargar.`}</p>
      )}
      {pdf.archivo ? (
        <div className="botones">
          <button type="button" onClick={() => sacar(pdf.archivo)}>
            <Icono nombre="compartir" />
            {seComparte(pdf.archivo) ? 'Compartir' : 'Descargar'}
          </button>
          <button type="button" className="secundario" onClick={() => preparar(version + 1)}>
            <Icono nombre="cambiar" />
            Otra versión
          </button>
        </div>
      ) : (
        <button type="button" className="secundario" disabled={haciendo} onClick={() => preparar(version)}>
          {haciendo ? 'Preparando…' : 'Preparar'}
        </button>
      )}
    </section>
  )
}

function Montaje({ viaje, datos }) {
  const { pedir } = useAuth()
  const base = `/viajes/${viaje.id}`
  const decorado = useRef(null)
  const cara = useRef(null)
  const dorso = useRef(null)
  const [ajustes, setAjustes] = useState(() => recordados(viaje))
  const [detras, setDetras] = useState(false)
  const [retocando, setRetocando] = useState(false)
  const [delante, setDelante] = useState(null) // { cual, imagen, paisaje }: lo que ya se ha cargado
  const [postal, setPostal] = useState(null)
  const [error, setError] = useState('')

  const { fotos } = datos
  const cambiar = (cambio) => {
    const nuevos = { ...ajustes, ...cambio }
    setAjustes(nuevos)
    setPostal(null)
    try {
      sessionStorage.setItem(claveDe(viaje), JSON.stringify(nuevos))
    } catch {
      // sin sitio o en privado: solo se pierde al salir
    }
  }
  const { conGrupo, deudas, version, escrita } = ajustes
  const elegida = ajustes.foto === DIBUJO || fotos.some(({ id }) => id === ajustes.foto) ? ajustes.foto : (fotos[0]?.id ?? DIBUJO)
  const propuesta = useMemo(() => carta(datos, { version, deudas }), [datos, version, deudas])
  const texto = escrita?.texto ?? propuesta.texto
  const despedida = escrita?.despedida ?? propuesta.despedida

  useEffect(() => {
    let cancelado = false
    const cargar = async () => {
      const [paisaje] = await Promise.all([comoImagen(decorado.current.querySelector('svg')), cargarRecortes()])
      const imagen = elegida === DIBUJO ? paisaje : await traerFoto(pedir, `${base}/album/${elegida}`).then(createImageBitmap)
      if (!cancelado) setDelante({ cual: elegida, imagen, paisaje })
    }
    cargar().catch(() => !cancelado && setError('No se ha podido cargar la foto. Comprueba la conexión o elige otra.'))
    return () => {
      cancelado = true
    }
  }, [pedir, base, elegida])

  useEffect(() => {
    if (!delante) return
    let cancelado = false
    pintarCara(cara.current, { viaje, foto: delante.imagen, conGrupo })
    pintarDorso(dorso.current, { viaje, carta: { saludo: 'Queridos nosotros:', texto, despedida } })
    // Se preparan ya: al pulsar «Compartir» no se puede hacer esperar al navegador
    const nombre = deArchivo(viaje.nombre)
    Promise.all([aArchivo(cara.current, `postal-${nombre}.jpg`), aArchivo(dorso.current, `postal-${nombre}-dorso.jpg`)])
      .then((archivos) => !cancelado && setPostal(archivos))
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [viaje, delante, conGrupo, texto, despedida])

  const paraPdf = (alPasar) => ({ ...datos, alPasar, traer: ({ id }) => traerFoto(pedir, `${base}/album/${id}`) })
  const nombre = deArchivo(viaje.nombre)
  const elegir = (foto) => {
    setError('')
    setDetras(false)
    cambiar({ foto })
  }
  const escribir = (cambio) => {
    setDetras(true)
    cambiar({ escrita: { texto, despedida, ...cambio } })
  }

  return (
    <div className="recuerdo">
      <div hidden ref={decorado}>
        <Paisaje id={viaje.id} />
      </div>
      <button type="button" className="postal" data-lista={Boolean(delante)} onClick={() => setDetras(!detras)} aria-label="Dar la vuelta a la postal">
        <canvas ref={cara} hidden={detras} role="img" aria-label={`Postal de ${ciudadDe(viaje.destino)}`} />
        <canvas ref={dorso} hidden={!detras} role="img" aria-label={`Dorso de la postal: ${texto} ${despedida}`} />
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" disabled={!postal} onClick={() => sacar(postal)}>
          <Icono nombre="compartir" />
          {seComparte(postal) ? 'Compartir' : 'Descargar'}
        </button>
        <button type="button" className="secundario" onClick={() => setDetras(!detras)}>
          <Icono nombre="cambiar" />
          Dar la vuelta
        </button>
      </div>
      <button type="button" className="secundario" aria-expanded={retocando} onClick={() => setRetocando(!retocando)}>
        <Icono nombre={retocando ? 'cerrar' : 'lapiz'} />
        {retocando ? 'Ya está' : 'Retocar'}
      </button>
      {retocando && (
        <section className="tarjeta retoques" aria-label="Retocar la postal">
          {fotos.length > 0 && (
            <fieldset>
              <legend>La foto de delante</legend>
              <ul className="tira-fotos">
                {fotos.map(({ id, pie }, i) => (
                  <li key={id}>
                    <button type="button" aria-pressed={id === elegida} onClick={() => elegir(id)}>
                      <Mini ruta={`${base}/album/${id}/mini`} alt={pie ?? `Foto ${i + 1}`} />
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" aria-pressed={elegida === DIBUJO} onClick={() => elegir(DIBUJO)}>
                    <Paisaje id={viaje.id} />
                    <span className="solo-lector">Un dibujo en vez de una foto</span>
                  </button>
                </li>
              </ul>
            </fieldset>
          )}
          <Interruptor
            activo={conGrupo}
            onCambio={(valor) => {
              setDetras(false)
              cambiar({ conGrupo: valor })
            }}
          >
            Vuestros personajes delante
          </Interruptor>
          {quienMasDebe(viaje, datos.saldos) && (
            <Interruptor activo={deudas} onCambio={(valor) => cambiar({ deudas: valor, escrita: null })}>
              Contar quién debe dinero
            </Interruptor>
          )}
          <CampoFormulario
            id="carta"
            etiqueta="La carta"
            como="textarea"
            rows={7}
            maxLength={LARGO_CARTA}
            valor={texto}
            onChange={(valor) => escribir({ texto: valor })}
          />
          <CampoFormulario
            id="despedida"
            etiqueta="La despedida"
            maxLength={LARGO_DESPEDIDA}
            valor={despedida}
            onChange={(valor) => escribir({ despedida: valor })}
          />
          <button
            type="button"
            className="secundario"
            onClick={() => {
              setDetras(true)
              cambiar({ version: version + 1, escrita: null })
            }}
          >
            <Icono nombre="cambiar" />
            Escribir otra
          </button>
        </section>
      )}

      {/* Si cambia la postal, el álbum ya no la lleva igual: se vuelve a preparar */}
      {postal && (
        <>
          <EnPdf
            key={`album-${elegida}-${conGrupo}-${texto}-${despedida}`}
            titulo="Álbum de recortes"
            texto="Las fotos pegadas con celo, los tiques y los planes. En PDF."
            icono="cuadro"
            archivo={`album-${nombre}.pdf`}
            hacer={({ version: cual, alPasar }) =>
              hacerAlbum(paraPdf(alPasar), {
                foto: delante.imagen,
                paisaje: delante.paisaje,
                conGrupo,
                postal: { cara: cara.current, dorso: dorso.current },
                version: cual,
              })
            }
          />
          <EnPdf
            key={`revista-${elegida}-${deudas}`}
            titulo="Revista ¡VIAXE!"
            texto="Todos los cotilleos del viaje, con horóscopo. En PDF."
            icono="megafono"
            archivo={`viaxe-${nombre}.pdf`}
            hacer={async ({ version: cual, alPasar }) =>
              hacerRevista(paraPdf(alPasar), {
                foto: elegida === DIBUJO ? await deNoche() : delante.imagen,
                paisaje: delante.paisaje,
                deudas,
                version: cual,
              })
            }
          />
        </>
      )}
    </div>
  )
}

function Recuerdo({ viaje }) {
  const base = `/viajes/${viaje.id}`
  const listas = [
    useDatos(`${base}/actividades`),
    useDatos(`${base}/transportes`),
    useDatos(`${base}/album`),
    useDatos(`${base}/gastos`),
    useDatos(`${base}/premios`),
  ]
  const [actividades, transportes, album, gastos, premios] = listas.map(({ datos }) => datos)
  const datos = useMemo(
    () =>
      actividades && transportes && album && gastos && premios
        ? {
            viaje,
            actividades: actividades.actividades,
            transportes: transportes.transportes,
            fotos: album.fotos,
            gastos: gastos.gastos,
            total: gastos.total,
            saldos: gastos.saldos,
            premios: premios.premios,
          }
        : null,
    [viaje, actividades, transportes, album, gastos, premios],
  )
  if (datos) return <Montaje viaje={viaje} datos={datos} />
  return <EstadoCarga error={listas.find(({ error }) => error)?.error} onReintentar={() => listas.forEach(({ recargar }) => recargar())} />
}

const RecuerdoPage = () => <Seccion id="recuerdo" titulo="Recuerdos" Contenido={Recuerdo} />

export default RecuerdoPage
