import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import BotonConfirmar from '../components/BotonConfirmar.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'
import Icono from '../components/Icono.jsx'
import Vacio from '../components/Vacio.jsx'
import Visor from '../components/Visor.jsx'
import { guardar } from '../conexion/guardado.js'
import FormularioDocumento from './FormularioDocumento.jsx'
import { CLASES } from './documentos.js'
import { useDatos } from './useDatos.js'
import { useEnvio } from './useEnvio.js'

function Abierto({ documento, ruta, onCerrar, onBorrado }) {
  const { pedir } = useAuth()
  const { enviando, error, enviar } = useEnvio(async () => {
    await pedir(ruta, { method: 'DELETE' })
    onBorrado()
  })
  return (
    <Visor titulo={documento.nombre} ruta={ruta} onCerrar={onCerrar}>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <BotonConfirmar
        icono="papelera"
        pregunta={`¿Borrar «${documento.nombre}»? No se puede deshacer.`}
        confirmar="Sí, borrar"
        disabled={enviando}
        onConfirmar={enviar}
      >
        Borrar
      </BotonConfirmar>
    </Visor>
  )
}

// Entradas, seguros y demás papeles, a un toque.
function Documentos({ viaje }) {
  const { pedir } = useAuth()
  const ruta = `/viajes/${viaje.id}/documentos`
  const { datos, error, recargar } = useDatos(ruta)
  const [abierto, setAbierto] = useState(null)
  const [anadiendo, setAnadiendo] = useState(false)

  async function subir(formulario) {
    const { documento } = await pedir(ruta, { method: 'POST', body: formulario })
    await guardar(`${ruta}/${documento.id}`, formulario.get('archivo'))
    setAnadiendo(false)
    recargar()
  }

  return (
    <section className="apartado" aria-labelledby="documentos-titulo">
      <h2 id="documentos-titulo">Entradas y documentos</h2>
      {(error || !datos) && <EstadoCarga error={error} onReintentar={recargar} />}
      {datos?.documentos.length === 0 && !anadiendo && (
        <Vacio icono="qr">Entradas con su QR, el seguro… Se abren también sin conexión.</Vacio>
      )}
      {datos?.documentos.length > 0 && (
        <ul className="documentos">
          {datos.documentos.map((documento) => (
            <li key={documento.id}>
              <button type="button" data-clase={documento.clase} onClick={() => setAbierto(documento)}>
                <Icono nombre={CLASES[documento.clase].icono} tam={36} />
                <strong>{documento.nombre}</strong>
                <small>{documento.solo_yo ? 'Solo lo ves tú' : CLASES[documento.clase].nombre}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {anadiendo && <FormularioDocumento onGuardar={subir} onCancelar={() => setAnadiendo(false)} />}
      {datos && !anadiendo && (
        <button type="button" onClick={() => setAnadiendo(true)}>
          <Icono nombre="mas" />
          Añadir documento
        </button>
      )}
      {abierto && (
        <Abierto
          documento={abierto}
          ruta={`${ruta}/${abierto.id}`}
          onCerrar={() => setAbierto(null)}
          onBorrado={() => {
            setAbierto(null)
            recargar()
          }}
        />
      )}
    </section>
  )
}

export default Documentos
