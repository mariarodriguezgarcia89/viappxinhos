// Lo que se ve mientras llegan los datos o si no han podido llegar.
function EstadoCarga({ error, onReintentar }) {
  if (!error) return <p role="status">Cargando…</p>
  return (
    <div role="alert" className="aviso">
      <p className="error">{error.message}</p>
      {error.status !== 404 && (
        <button type="button" className="secundario" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  )
}

export default EstadoCarga
