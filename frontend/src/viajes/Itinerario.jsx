import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import FormularioActividad from './FormularioActividad.jsx'
import { diaCorto, diasDelViaje, numeroDeDia } from './fechas.js'
import { TIPOS } from './tipos.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

function Actividad({ actividad, onEditar, onBorrar }) {
  const { enviando, error, enviar } = useEnvio(onBorrar)
  return (
    <article className="tarjeta actividad" data-tipo={actividad.tipo}>
      <p className="suave">
        {actividad.hora && <strong>{actividad.hora} · </strong>}
        {TIPOS[actividad.tipo]}
      </p>
      <h3>{actividad.titulo}</h3>
      {actividad.lugar && <p>{actividad.lugar}</p>}
      {actividad.nota && <p className="nota suave">{actividad.nota}</p>}
      {actividad.enlace && (
        <p>
          <a href={actividad.enlace} target="_blank" rel="noopener noreferrer">
            Abrir enlace<span className="solo-lector"> de {actividad.titulo} (en otra pestaña)</span>
          </a>
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="botones">
        <button type="button" className="secundario" onClick={onEditar}>
          Editar
        </button>
        <BotonConfirmar
          pregunta="¿Borrar esta actividad? No se puede deshacer."
          confirmar="Sí, borrar"
          disabled={enviando}
          onConfirmar={enviar}
        >
          Borrar
        </BotonConfirmar>
      </div>
    </article>
  )
}

function Itinerario({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/actividades`
  const { datos, error, recargar } = useDatos(ruta)
  // null: nada · { fecha }: nueva en ese día · actividad: la que se edita
  const [editando, setEditando] = useState(null)

  if (!datos) return <EstadoCarga error={error} onReintentar={recargar} />
  const { actividades } = datos
  const dias = diasDelViaje(viaje, actividades.map(({ fecha }) => fecha))

  async function guardar(body) {
    const { id } = editando
    await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    setEditando(null)
    recargar()
  }
  async function borrar(id) {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    recargar()
  }
  const formulario = () => (
    <FormularioActividad
      key={editando.id ?? editando.fecha}
      actividad={editando}
      viaje={viaje}
      onGuardar={guardar}
      onCancelar={() => setEditando(null)}
    />
  )
  const nuevaSinDia = editando && !editando.id && !dias.includes(editando.fecha)

  return (
    <section className="apartado" aria-label="Itinerario">
      {error && <EstadoCarga error={error} onReintentar={recargar} />}
      {dias.map((dia) => {
        const delDia = actividades.filter(({ fecha }) => fecha === dia)
        const nueva = editando && !editando.id && editando.fecha === dia
        const numero = numeroDeDia(viaje, dia)
        return (
          <section key={dia} className="dia" aria-label={diaCorto(dia)}>
            <header className="dia-cabecera">
              <h2>
                {numero ? `Día ${numero}` : 'Fuera del viaje'}
                <small>{diaCorto(dia)}</small>
              </h2>
              {!nueva && (
                <button type="button" className="secundario" onClick={() => setEditando({ fecha: dia })}>
                  Añadir<span className="solo-lector"> actividad el {diaCorto(dia)}</span>
                </button>
              )}
            </header>
            {delDia.length === 0 && !nueva && <p className="suave">Nada apuntado.</p>}
            {delDia.map((actividad) =>
              editando?.id === actividad.id ? (
                formulario()
              ) : (
                <Actividad
                  key={actividad.id}
                  actividad={actividad}
                  onEditar={() => setEditando(actividad)}
                  onBorrar={() => borrar(actividad.id)}
                />
              ),
            )}
            {nueva && formulario()}
          </section>
        )
      })}
      {/* Viajes largos: no se pintan los días vacíos, así que hace falta otra forma de añadir */}
      {!dias.includes(viaje.fecha_inicio) && !nuevaSinDia && (
        <button type="button" onClick={() => setEditando({ fecha: viaje.fecha_inicio })}>
          Añadir actividad
        </button>
      )}
      {nuevaSinDia && formulario()}
    </section>
  )
}

export default Itinerario
