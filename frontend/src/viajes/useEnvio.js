import { useState } from 'react'

// Estado de un formulario que se envía a la API: error general, errores por campo y espera.
export function useEnvio(accion) {
  const [estado, setEstado] = useState({ enviando: false, error: '', campos: {} })

  async function enviar(event) {
    event?.preventDefault()
    setEstado({ enviando: true, error: '', campos: {} })
    try {
      await accion()
      setEstado({ enviando: false, error: '', campos: {} })
    } catch (err) {
      const campos = Object.fromEntries((err.detalles ?? []).map((d) => [d.campo, d.mensaje]))
      const hayCampos = Object.keys(campos).length > 0
      setEstado({ enviando: false, error: hayCampos ? 'Revisa los campos marcados.' : err.message, campos })
    }
  }

  return { ...estado, enviar }
}
