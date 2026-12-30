import { useState } from 'react'
import BotonMostrar from './BotonMostrar.jsx'
import CampoFormulario from './CampoFormulario.jsx'

const MINIMO = 8

// Contraseña nueva escrita dos veces; el ojo de cualquiera de los campos vale para los dos. Avisa sobre la marcha de si coinciden; al enviar,
// quien lo usa comprueba que sean iguales.
function CamposContrasenaNueva({ password, onPassword, repetida, onRepetida, error, etiqueta = 'Contraseña' }) {
  const [visible, setVisible] = useState(false)
  const comunes = {
    tipo: visible ? 'text' : 'password',
    autoComplete: 'new-password',
    autoCapitalize: 'none',
    spellCheck: false,
    minLength: MINIMO,
    maxLength: 72,
    accion: <BotonMostrar visible={visible} onChange={setVisible} />,
  }
  // Mientras se está escribiendo bien la segunda, no se da por mala.
  const distintas = repetida !== '' && !password.startsWith(repetida)
  const iguales = password.length >= MINIMO && password === repetida

  return (
    <div className="contrasena-nueva">
      <CampoFormulario {...comunes} id="password" etiqueta={etiqueta} valor={password} onChange={onPassword} error={error} />
      <CampoFormulario {...comunes} id="password-repetida" etiqueta="Repítela" valor={repetida} onChange={onRepetida} />
      <p role="status" className={distintas ? 'error' : undefined}>
        {distintas ? 'No coinciden' : iguales ? '✓ Coinciden' : `Mínimo ${MINIMO} caracteres`}
      </p>
    </div>
  )
}

export default CamposContrasenaNueva
