// URL base de la API. En local apunta al backend de desarrollo;
// en Vercel se define VITE_API_URL con la URL de Render.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
