import { Navigate, Route, Routes } from 'react-router'
import RutaProtegida from './auth/RutaProtegida.jsx'
import InicioPage from './pages/InicioPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegistroPage from './pages/RegistroPage.jsx'
import PersonajePage from './pages/PersonajePage.jsx'
import PrivacidadPage from './pages/PrivacidadPage.jsx'
import AvisoLegalPage from './pages/AvisoLegalPage.jsx'
import CuentaPage from './pages/CuentaPage.jsx'
import NuevoViajePage from './pages/NuevoViajePage.jsx'
import ViajePage from './pages/ViajePage.jsx'
import UnirsePage from './pages/UnirsePage.jsx'

function App() {
  return (
    <main>
      <Routes>
        <Route element={<RutaProtegida />}>
          <Route path="/" element={<InicioPage />} />
          <Route path="/personaje" element={<PersonajePage />} />
          <Route path="/viajes/nuevo" element={<NuevoViajePage />} />
          <Route path="/viajes/:viajeId/:apartado?" element={<ViajePage />} />
          <Route path="/unirse/:codigo?" element={<UnirsePage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
        <Route path="/cuenta" element={<CuentaPage />} />
        <Route path="/privacidad" element={<PrivacidadPage />} />
        <Route path="/aviso-legal" element={<AvisoLegalPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default App
