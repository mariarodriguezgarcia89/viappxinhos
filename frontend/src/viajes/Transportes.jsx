import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import FormularioTransporte from './FormularioTransporte.jsx'
import Transporte from './Transporte.jsx'
import { subirBillete } from './billetes.js'
import { useDatos } from './useDatos.js'

const lista = new Intl.ListFormat('es')

// El primero suele ser la ida, y el segundo, volver por el mismo camino.
function proponer(viaje, transportes) {
  const [ida] = transportes
  if (!ida) return { destino: viaje.destino.split(',')[0].trim(), fecha_salida: viaje.fecha_inicio }
  if (transportes.length > 1) return { fecha_salida: viaje.fecha_fin }
  return { tipo: ida.tipo, origen: ida.destino, destino: ida.origen, compania: ida.compania, fecha_salida: viaje.fecha_fin }
}

function Transportes({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/transportes`
  const { datos, error, recargar } = useDatos(ruta)
  // null: ninguno · 'nuevo' · id del que se está editando
  const [editando, setEditando] = useState(null)
  const [aviso, setAviso] = useState('')

  const guardar = (id) => async (body, billete) => {
    setAviso('')
    const { transporte } = await pedir(id ? `${ruta}/${id}` : ruta, { method: id ? 'PUT' : 'POST', body })
    if (billete) {
      // Con el transporte ya guardado, un fallo aquí no debe hacer que se guarde dos veces
      const de = body.viajeros.length === 1 ? body.viajeros[0] : null
      await subirBillete(pedir, `${ruta}/${transporte.id}`, billete, de).catch((err) =>
        setAviso(`El transporte está guardado, pero el billete no: ${err.message} Añádelo desde su tarjeta.`),
      )
    }
    setEditando(null)
    recargar()
  }
  const borrar = async (id) => {
    await pedir(`${ruta}/${id}`, { method: 'DELETE' })
    recargar()
  }

  const transportes = datos?.transportes ?? []
  const apuntados = new Set(transportes.flatMap(({ viajeros }) => viajeros))
  const faltan = transportes.length > 0 ? viaje.participantes.filter(({ id }) => !apuntados.has(id)) : []

  return (
    <section className="apartado" aria-labelledby="transporte-titulo">
      <h2 id="transporte-titulo">Transporte</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos && transportes.length === 0 && editando !== 'nuevo' && (
        <Vacio icono="billete">Guarda aquí vuelos, trenes o autobuses, con su billete.</Vacio>
      )}
      {faltan.length > 0 && (
        <p className="falta">
          <Icono nombre="grupo" />
          <span>Falta apuntar cómo {faltan.length === 1 ? 'viaja' : 'viajan'} {lista.format(faltan.map(({ nombre }) => nombre))}.</span>
        </p>
      )}
      {aviso && (
        <p role="alert" className="error">
          {aviso}
        </p>
      )}
      {transportes.map((transporte) =>
        editando === transporte.id ? (
          <FormularioTransporte
            key={transporte.id}
            transporte={transporte}
            viaje={viaje}
            onGuardar={guardar(transporte.id)}
            onCancelar={() => setEditando(null)}
          />
        ) : (
          <Transporte
            key={transporte.id}
            transporte={transporte}
            viaje={viaje}
            ruta={`${ruta}/${transporte.id}`}
            onEditar={() => setEditando(transporte.id)}
            onBorrar={() => borrar(transporte.id)}
            onCambio={recargar}
          />
        ),
      )}
      {editando === 'nuevo' && (
        <FormularioTransporte
          viaje={viaje}
          propuesta={proponer(viaje, transportes)}
          onGuardar={guardar()}
          onCancelar={() => setEditando(null)}
        />
      )}
      {datos && editando === null && (
        <button type="button" onClick={() => setEditando('nuevo')}>
          <Icono nombre="mas" />
          Añadir transporte
        </button>
      )}
    </section>
  )
}

export default Transportes
