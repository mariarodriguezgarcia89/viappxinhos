import { useEffect, useState } from 'react'
import { API_URL } from '../api.js'

// Comprueba que el frontend llega al backend (GET /health).
// Render gratuito tarda unos segundos en despertar la primera vez.
function EstadoApi() {
  const [estado, setEstado] = useState('comprobando')

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((res) => setEstado(res.ok ? 'ok' : 'error'))
      .catch((err) => {
        if (err.name !== 'AbortError') setEstado('error')
      })
    return () => controller.abort()
  }, [])

  const textos = {
    comprobando: 'Conectando con el servidor…',
    ok: 'Servidor conectado ✅',
    error: 'No se puede conectar con el servidor ❌',
  }

  return <p role="status">{textos[estado]}</p>
}

export default EstadoApi
