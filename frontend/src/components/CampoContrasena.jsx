import { useState } from 'react'
import BotonMostrar from './BotonMostrar.jsx'
import CampoFormulario from './CampoFormulario.jsx'

// Contraseña que ya existe (entrar, confirmar un borrado), con el ojo para verla.
function CampoContrasena(props) {
  const [visible, setVisible] = useState(false)
  return (
    <CampoFormulario
      {...props}
      tipo={visible ? 'text' : 'password'}
      autoComplete="current-password"
      autoCapitalize="none"
      spellCheck={false}
      accion={<BotonMostrar visible={visible} onChange={setVisible} />}
    />
  )
}

export default CampoContrasena
