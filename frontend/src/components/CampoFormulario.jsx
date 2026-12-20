function CampoFormulario({ id, etiqueta, tipo = 'text', valor, onChange, autoComplete }) {
  return (
    <div>
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        type={tipo}
        value={valor}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        required
      />
    </div>
  )
}

export default CampoFormulario
