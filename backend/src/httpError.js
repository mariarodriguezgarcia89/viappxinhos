// Error con código HTTP y mensaje seguro para mostrar a la usuaria.
export function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  err.expose = true
  return err
}
