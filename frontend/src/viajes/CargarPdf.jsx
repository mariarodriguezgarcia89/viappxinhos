import { useRef, useState } from 'react'
import Icono from '../components/Icono.jsx'
import { leerPdf } from '../reserva/leerPdf.js'

const lista = new Intl.ListFormat('es')

// 'necesarios': { campo: 'cómo se llama' }, para decir cuáles faltan.
function resumen(datos, necesarios) {
  const cuantos = Object.keys(datos).length
  if (cuantos === 0) return 'No hemos reconocido ningún dato en ese PDF. Rellénalo a mano.'
  const faltan = Object.keys(necesarios).filter((campo) => !datos[campo])
  const revisa = faltan.length > 0 ? ` No hemos encontrado ${lista.format(faltan.map((c) => necesarios[c]))}.` : ''
  return `${cuantos === 1 ? '1 dato rellenado' : `${cuantos} datos rellenados`}.${revisa} Revísalo todo antes de guardar.`
}

// Elige un PDF, lo lee en el dispositivo y pasa a 'onPdf' lo leído y el archivo. 'onPdf' devuelve los
// datos que haya reconocido.
function CargarPdf({ boton, ayuda, etiqueta, necesarios, conFoto, onPdf }) {
  const entrada = useRef(null)
  const [estado, setEstado] = useState({ leyendo: false, aviso: '', error: '' })

  async function cargar(event) {
    const archivo = event.target.files[0]
    event.target.value = '' // para poder elegir otra vez el mismo
    if (!archivo) return
    setEstado({ leyendo: true, aviso: '', error: '' })
    try {
      const datos = onPdf(await leerPdf(archivo, { conFoto }), archivo)
      setEstado({ leyendo: false, aviso: resumen(datos, necesarios), error: '' })
    } catch (err) {
      setEstado({ leyendo: false, aviso: '', error: err.message })
    }
  }

  return (
    <div className="cargar">
      <input ref={entrada} type="file" accept="application/pdf,.pdf" hidden onChange={cargar} aria-label={etiqueta} />
      <button type="button" disabled={estado.leyendo} onClick={() => entrada.current.click()}>
        <Icono nombre="documento" />
        {estado.leyendo ? 'Leyendo…' : boton}
      </button>
      <p role="status">{estado.aviso || ayuda}</p>
      {estado.error && (
        <p role="alert" className="error">
          {estado.error}
        </p>
      )}
    </div>
  )
}

export default CargarPdf
