// Quiénes del grupo: se marcan con un toque. 'personas' es [{ id, nombre }] y 'elegidas', una lista de ids.
function ElegirViajeros({ titulo, personas, elegidas, onChange, error }) {
  return (
    <fieldset className="viajeros">
      <legend>{titulo}</legend>
      {personas.map(({ id, nombre }) => (
        <label key={id}>
          <input
            type="checkbox"
            checked={elegidas.includes(id)}
            onChange={(event) =>
              onChange(event.target.checked ? [...elegidas, id] : elegidas.filter((otra) => otra !== id))
            }
          />
          <span>{nombre}</span>
        </label>
      ))}
      {error && <p className="error-campo">{error}</p>}
    </fieldset>
  )
}

export default ElegirViajeros
