// URL base de la API. En local apunta al backend de desarrollo;
// en Vercel se define VITE_API_URL con la URL de Render.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// Error de la API con el código HTTP y, si hay, los errores por campo.
export class ApiError extends Error {
  constructor(message, status, detalles = []) {
    super(message)
    this.status = status
    this.detalles = detalles
  }
}

export async function apiFetch(ruta, { method = 'GET', body, token, comoBlob = false } = {}) {
  const headers = {}
  const talCual = body instanceof Blob || body instanceof FormData
  // Con un FormData, el tipo lo pone el navegador
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = talCual ? body.type : 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body === undefined || talCual ? body : JSON.stringify(body),
    })
  } catch {
    // Render gratuito tarda unos segundos en despertar tras un rato sin uso.
    throw new ApiError(
      navigator.onLine
        ? 'No se puede conectar con el servidor. Espera unos segundos y vuelve a intentarlo.'
        : 'Sin conexión. Inténtalo de nuevo cuando vuelva.',
      0,
    )
  }

  if (res.ok && comoBlob) return res.blob()
  const datos = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError(datos.error ?? 'Algo ha ido mal', res.status, datos.detalles)
  }
  return datos
}
