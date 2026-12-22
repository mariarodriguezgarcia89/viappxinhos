import { Navigate, Route, Routes } from 'react-router'
import RutaProtegida from './auth/RutaProtegida.jsx'
import InicioPage from './pages/InicioPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegistroPage from './pages/RegistroPage.jsx'
import PersonajePage from './pages/PersonajePage.jsx'
import PrivacidadPage from './pages/PrivacidadPage.jsx'

function App() {
  return (
    <main>
      <Routes>
        <Route element={<RutaProtegida />}>
          <Route path="/" element={<InicioPage />} />
          <Route path="/personaje" element={<PersonajePage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
        <Route path="/privacidad" element={<PrivacidadPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default App
