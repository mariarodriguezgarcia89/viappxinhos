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

export async function apiFetch(ruta, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // Render gratuito tarda unos segundos en despertar tras un rato sin uso.
    throw new ApiError(
      'No se puede conectar con el servidor. Espera unos segundos y vuelve a intentarlo.',
      0,
    )
  }

  const datos = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError(datos.error ?? 'Algo ha ido mal', res.status, datos.detalles)
  }
  return datos
}
