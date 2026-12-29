import { useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { buscarFotos } from './buscar.js'
import { guardarFoto } from './propias.js'

const ESPERA = 6000

// La foto de un formulario. Se propone sola al cambiar el sitio, y deja de proponerse si se elige otra
// o se quita. 'preparar' da la que hay que guardar.
export function useFoto(inicial, { viajeId, ciudad, sitio: sitioInicial = '' } = {}) {
  const { pedir } = useAuth()
  const [foto, setFoto] = useState(inicial ?? null)
  const [opciones, setOpciones] = useState([])
  const [estado, setEstado] = useState({ buscando: false, aviso: '' })
  const decidida = useRef(Boolean(inicial?.id)) // una propia no se cambia sola
  const propuesta = useRef(sitioInicial)
  const turno = useRef(0)

  function elegir(nueva) {
    decidida.current = true
    setFoto(nueva)
  }

  async function buscar(sitio) {
    const mio = ++turno.current
    setEstado({ buscando: true, aviso: '' })
    try {
      const fotos = await buscarFotos(sitio, ciudad)
      if (turno.current !== mio) return
      setOpciones(fotos)
      setEstado({ buscando: false, aviso: fotos.length === 0 ? 'Sin fotos. Prueba con otro nombre.' : '' })
      if (!decidida.current) setFoto(fotos[0] ?? null)
    } catch {
      if (turno.current === mio) {
        setEstado({ buscando: false, aviso: 'Ahora no se pueden buscar fotos.' })
      }
    }
  }

  // Al salir del campo del sitio
  function proponer(sitio) {
    if (decidida.current || !sitio.trim() || propuesta.current === sitio) return
    propuesta.current = sitio
    buscar(sitio)
  }

  // Si se guarda sin esperar a la búsqueda, se espera un poco. Sin foto también se puede guardar.
  async function preparar(sitio = '') {
    if (!decidida.current && sitio.trim() && (estado.buscando || propuesta.current !== sitio)) {
      const tarde = new Promise((listo) => setTimeout(listo, ESPERA, []))
      const [primera] = await Promise.race([buscarFotos(sitio, ciudad), tarde]).catch(() => [])
      return primera ?? null
    }
    // En un viaje nuevo aún no hay dónde subir la propia: la sube quien lo crea
    return foto?.blob && !viajeId ? foto : guardarFoto(pedir, viajeId, foto)
  }

  return { foto, opciones, ...estado, elegir, buscar, proponer, preparar }
}
