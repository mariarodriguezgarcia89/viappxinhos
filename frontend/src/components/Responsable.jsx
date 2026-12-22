const NOMBRE = import.meta.env.VITE_RESPONSABLE
const EMAIL = import.meta.env.VITE_CONTACTO_EMAIL

// Quién responde de la app. Se rellena con variables de entorno para no dejarlo en el repo.
function Responsable() {
  if (!NOMBRE || !EMAIL) return <p>Los datos de contacto todavía no están publicados.</p>
  return (
    <p>
      {NOMBRE} · <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
    </p>
  )
}

export default Responsable
