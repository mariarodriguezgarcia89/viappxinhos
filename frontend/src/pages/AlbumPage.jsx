import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Mini from '../album/Mini.jsx'
import VisorFotos from '../album/VisorFotos.jsx'
import { porDias } from '../album/dia.js'
import { subirFotos } from '../album/subir.js'
import Cabecera from '../components/Cabecera.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import { seVeEn } from '../viajes/avisos.js'
import { diaCorto } from '../viajes/fechas.js'
import { quienEs } from '../viajes/personas.js'
import { useAvisos } from '../viajes/useAvisos.js'
import { useDatos } from '../viajes/useDatos.js'

// En el ordenador no hay cámara que abrir: el botón haría lo mismo que el de subir
const CON_CAMARA = matchMedia('(pointer: coarse)').matches
const porFecha = (a, b) => a.dia.localeCompare(b.dia)

function Album({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/album`
  const { datos, error, recargar, cambiar } = useDatos(ruta)
  const { avisos, marcarVistos } = useAvisos()
  const entrada = useRef(null)
  const camara = useRef(null)
  const [subida, setSubida] = useState(null) // { van, total } mientras se suben
  const [aviso, setAviso] = useState({ error: '', texto: '' })
  const [abierta, setAbierta] = useState(null)

  // Entrar aquí cuenta como ver sus notificaciones. Si falla, siguen pendientes.
  const cargado = Boolean(datos)
  useEffect(() => {
    const deAqui = avisos?.filter((uno) => seVeEn(uno, viaje.id, 'album') && uno.tipo !== 'viaje') ?? []
    if (cargado && deAqui.length > 0) marcarVistos(deAqui).catch(() => {})
  }, [avisos, cargado, viaje.id, marcarVistos])

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { fotos, maximo } = datos
  const caben = maximo - fotos.length
  const ponerFotos = (cambio) => cambiar((antes) => ({ ...antes, fotos: cambio(antes.fotos) }))

  async function anadir(event) {
    const elegidas = [...event.target.files]
    event.target.value = ''
    if (elegidas.length === 0) return
    const archivos = elegidas.slice(0, caben)
    const sobran = elegidas.length - archivos.length
    let van = 0
    setAviso({ error: '', texto: '' })
    setSubida({ van, total: archivos.length })
    try {
      const malas = await subirFotos(pedir, ruta, archivos, (foto) => {
        van++
        setSubida({ van, total: archivos.length })
        ponerFotos((antes) => [...antes.filter(({ id }) => id !== foto.id), foto].sort(porFecha))
      })
      const pegas = [
        malas > 0 && (malas === 1 ? 'Una no se ha podido abrir.' : `${malas} no se han podido abrir.`),
        sobran > 0 && `${sobran === 1 ? 'Una no cabía' : `${sobran} no cabían`}: el álbum está lleno.`,
      ].filter(Boolean)
      const subidas = van === 1 ? '1 foto subida.' : `${van} fotos subidas.`
      setAviso(pegas.length > 0 ? { error: pegas.join(' '), texto: van > 0 ? subidas : '' } : { error: '', texto: subidas })
    } catch (err) {
      setAviso({ error: err.message, texto: `Se han subido ${van} de ${archivos.length}.` })
    }
    setSubida(null)
    recargar()
  }

  const autoraDe = ({ autora_id: id }) => quienEs(viaje, id)?.nombre ?? 'alguien que ya no está'
  const seVe = fotos.some(({ id }) => id === abierta)

  return (
    <div className="album">
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={anadir} aria-label="Fotos del dispositivo" />
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={anadir} aria-label="Foto de la cámara" />
      {caben > 0 ? (
        <div className="botones">
          {CON_CAMARA && (
            <button type="button" disabled={Boolean(subida)} onClick={() => camara.current.click()}>
              <Icono nombre="camara" />
              Hacer foto
            </button>
          )}
          <button
            type="button"
            className={CON_CAMARA ? 'secundario' : undefined}
            disabled={Boolean(subida)}
            onClick={() => entrada.current.click()}
          >
            <Icono nombre={CON_CAMARA ? 'cuadro' : 'camara'} />
            Subir fotos
          </button>
        </div>
      ) : (
        <p className="suave">El álbum está lleno: caben {maximo} fotos.</p>
      )}
      {subida && (
        <p className="suave">
          Subiendo {Math.min(subida.van + 1, subida.total)} de {subida.total}…
        </p>
      )}
      {subida && <progress value={subida.van} max={subida.total} aria-label="Fotos subidas" />}
      {aviso.error && (
        <p role="alert" className="error">
          {aviso.error}
        </p>
      )}
      <p role="status" className={aviso.texto ? 'suave' : 'solo-lector'}>
        {aviso.texto}
      </p>
      {fotos.length === 0 && !subida && (
        <Vacio icono="camara">Aquí se juntan las fotos de todo el grupo, ordenadas por días. Sube la primera.</Vacio>
      )}
      {porDias(viaje, fotos).map((grupo) => (
        <section key={grupo.dia} aria-label={`${grupo.titulo}, ${diaCorto(grupo.dia)}`}>
          <h2>
            {grupo.titulo} <small>{diaCorto(grupo.dia)}</small>
          </h2>
          <ul className="album-fotos" data-mosaico={grupo.fotos.length > 2 || undefined}>
            {grupo.fotos.map((foto) => (
              <li key={foto.id}>
                <button type="button" onClick={() => setAbierta(foto.id)}>
                  <Mini ruta={`${ruta}/${foto.id}/mini`} alt={foto.pie ?? `Foto de ${autoraDe(foto)}`} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {seVe && (
        <VisorFotos
          ruta={ruta}
          fotos={fotos}
          id={abierta}
          autoraDe={autoraDe}
          puedeBorrar={viaje.rol === 'creadora'}
          onVer={setAbierta}
          onCerrar={() => setAbierta(null)}
          onCambiada={(foto) => {
            ponerFotos((antes) => antes.map((otra) => (otra.id === foto.id ? foto : otra)).sort(porFecha))
            recargar()
          }}
          onBorrada={(foto, otra) => {
            setAbierta(otra?.id ?? null)
            ponerFotos((antes) => antes.filter(({ id }) => id !== foto.id))
            recargar()
          }}
        />
      )}
    </div>
  )
}

function AlbumPage() {
  const { viajeId } = useParams()
  const { datos, error, recargar } = useDatos(`/viajes/${viajeId}`)
  return (
    <section>
      <Cabecera titulo="Álbum de fotos" volver={`/viajes/${viajeId}/grupo`} a="Volver al grupo" />
      {datos ? <Album viaje={datos.viaje} /> : <EstadoCarga error={error} onReintentar={recargar} />}
    </section>
  )
}

export default AlbumPage
