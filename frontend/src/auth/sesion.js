// Dónde se guarda la sesión: con «Recordarme», en el dispositivo; sin ello, solo hasta que se cierre la pestaña.
const TOKEN = 'viappxinhos.token'
const EMAIL = 'viappxinhos.email'

export const leerToken = () => sessionStorage.getItem(TOKEN) ?? localStorage.getItem(TOKEN)

export function quitarToken() {
  sessionStorage.removeItem(TOKEN)
  localStorage.removeItem(TOKEN)
}

export function guardarToken(token, recordar) {
  quitarToken()
  ;(recordar ? localStorage : sessionStorage).setItem(TOKEN, token)
}

// El token nuevo de la misma sesión se queda donde estaba
export const cambiarToken = (token) => guardarToken(token, sessionStorage.getItem(TOKEN) === null)

// El último email recordado, para no escribirlo otra vez al volver a entrar. null lo olvida.
export const leerEmail = () => localStorage.getItem(EMAIL) ?? ''
export const recordarEmail = (email) => (email ? localStorage.setItem(EMAIL, email) : localStorage.removeItem(EMAIL))
