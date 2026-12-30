// Campo con su <label> y, si hay, el mensaje de error asociado (accesible).
// 'accion' es un botón que va dentro del campo, a la derecha.
// Con como="select" o como="textarea" cambia el tipo de control.
function CampoFormulario({
  id,
  etiqueta,
  como: Control = 'input',
  tipo = 'text',
  valor,
  onChange,
  autoComplete,
  error,
  accion,
  ...resto
}) {
  const idError = `${id}-error`
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className={accion ? 'control con-accion' : 'control'}>
        <Control
          id={id}
          type={Control === 'input' ? tipo : undefined}
          value={valor}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          required
          {...resto}
        />
        {accion}
      </div>
      {error && (
        <p id={idError} className="error-campo">
          {error}
        </p>
      )}
    </div>
  )
}

export default CampoFormulario
