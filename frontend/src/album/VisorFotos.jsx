import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import CampoFormulario from '../components/CampoFormulario.jsx'
import Icono from '../components/Icono.jsx'
import { sacar, seComparte } from '../compartir.js'
import { diaCorto, fechaDeHoy } from '../viajes/fechas.js'
import { useEnvio } from '../viajes/useEnvio.js'
import { traerFoto, useImagen } from './useImagen.js'

const DESLIZAR = 50 // píxeles para pasar a otra

function EditarPie({ foto, onGuardar, onCerrar }) {
  const [pie, setPie] = useState(foto.pie ?? '')
  const [dia, setDia] = useState(foto.dia)
  const { enviando, error, campos, enviar } = useEnvio(() => onGuardar({ pie, dia }))
  return (
    <form className="editar-pie" onSubmit={enviar}>
      <CampoFormulario
        id="pie"
        etiqueta="Pie de foto"
        valor={pie}
        onChange={setPie}
        error={campos.pie}
        maxLength={140}
        required={false}
        autoComplete="off"
        autoFocus
      />
      <CampoFormulario id="pie-dia" etiqueta="De qué día es" tipo="date" valor={dia} onChange={setDia} max={fechaDeHoy()} error={campos.dia} />
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  )
}

// Las fotos a pantalla completa. Se pasa de una a otra deslizando, con los botones o con las flechas.
function VisorFotos({ ruta, fotos, id, autoraDe, puedeBorrar, onVer, onCerrar, onCambiada, onBorrada }) {
  const { pedir, usuaria } = useAuth()
  const dialogo = useRef(null)
  const dedo = useRef(null)
  const [editando, setEditando] = useState(false)
  const lugar = fotos.findIndex((foto) => foto.id === id)
  const foto = fotos[lugar]
  const anterior = fotos[lugar - 1]
  const siguiente = fotos[lugar + 1]
  const grande = useImagen(`${ruta}/${id}`)
  const mini = useImagen(`${ruta}/${id}/mini`)
  const mia = foto.autora_id === usuaria.id

  const borrado = useEnvio(async () => {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    onBorrada(foto, siguiente ?? anterior)
  })

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])
  // La siguiente se va trayendo, para que salga al momento
  const luego = siguiente?.id
  useEffect(() => {
    if (luego) traerFoto(pedir, `${ruta}/${luego}`).catch(() => {})
  }, [pedir, ruta, luego])

  const ir = (otra) => {
    if (!otra || editando) return
    onVer(otra.id)
  }
  const archivo = grande.blob && new File([grande.blob], `viaje-${foto.dia}-${lugar + 1}.jpg`, { type: 'image/jpeg' })
  const autora = autoraDe(foto)
  const descripcion = foto.pie ?? `Foto de ${autora}, ${diaCorto(foto.dia)}`

  return (
    <dialog
      ref={dialogo}
      className="visor-fotos"
      aria-label="Fotos del viaje"
      onClose={onCerrar}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') ir(anterior)
        if (event.key === 'ArrowRight') ir(siguiente)
      }}
    >
      <header>
        <span>
          {lugar + 1} de {fotos.length}
        </span>
        <button type="button" className="solo-icono" aria-label="Cerrar" onClick={() => dialogo.current.close()}>
          <Icono nombre="cerrar" />
        </button>
      </header>
      <div
        className="visor-foto"
        onTouchStart={({ touches }) => {
          dedo.current = touches.length === 1 ? [touches[0].clientX, touches[0].clientY] : null
        }}
        onTouchEnd={({ changedTouches: [{ clientX, clientY }] }) => {
          if (!dedo.current || window.visualViewport?.scale > 1) return
          const [x, y] = [clientX - dedo.current[0], clientY - dedo.current[1]]
          dedo.current = null
          if (Math.abs(x) > DESLIZAR && Math.abs(x) > Math.abs(y)) ir(x > 0 ? anterior : siguiente)
        }}
      >
        {(grande.url ?? mini.url) && (
          <img key={id} src={grande.url ?? mini.url} alt={descripcion} data-borrosa={!grande.url || undefined} draggable={false} />
        )}
        {grande.error && (
          <p role="alert" className={mini.url ? 'visor-aviso' : undefined}>
            {grande.error}
          </p>
        )}
        {anterior && (
          <button type="button" className="solo-icono pasar" data-hacia="atras" aria-label="Foto anterior" onClick={() => ir(anterior)}>
            <Icono nombre="atras" />
          </button>
        )}
        {siguiente && (
          <button type="button" className="solo-icono pasar" data-hacia="adelante" aria-label="Foto siguiente" onClick={() => ir(siguiente)}>
            <Icono nombre="adelante" />
          </button>
        )}
      </div>
      <footer>
        {editando ? (
          <EditarPie
            foto={foto}
            onCerrar={() => setEditando(false)}
            onGuardar={async (cambio) => {
              const datos = await pedir(`${ruta}/${id}`, { method: 'PATCH', body: cambio })
              setEditando(false)
              onCambiada(datos.foto)
            }}
          />
        ) : (
          <>
            <p aria-live="polite">
              {foto.pie && <strong>{foto.pie}</strong>}
              <small>
                {mia ? 'Tuya' : autora} · {diaCorto(foto.dia)}
              </small>
            </p>
            {borrado.error && (
              <p role="alert" className="error">
                {borrado.error}
              </p>
            )}
            <div className="acciones">
              {mia && (
                <button type="button" className="secundario solo-icono" aria-label="Cambiar el pie o el día" onClick={() => setEditando(true)}>
                  <Icono nombre="lapiz" />
                </button>
              )}
              {(mia || puedeBorrar) && (
                <BotonConfirmar
                  key={id}
                  icono="papelera"
                  pregunta="¿Borrar esta foto del álbum? Dejará de verla todo el grupo."
                  confirmar="Sí, borrar"
                  disabled={borrado.enviando}
                  onConfirmar={borrado.enviar}
                >
                  Borrar
                </BotonConfirmar>
              )}
              <button type="button" disabled={!archivo} onClick={() => sacar(archivo)}>
                <Icono nombre="compartir" />
                {seComparte(archivo) ? 'Compartir' : 'Descargar'}
              </button>
            </div>
          </>
        )}
      </footer>
    </dialog>
  )
}

export default VisorFotos
