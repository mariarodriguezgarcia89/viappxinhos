import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import SinConexion from './conexion/SinConexion.jsx'
import Gritos from './gritos/Gritos.jsx'
import BarraInferior from './components/BarraInferior.jsx'
import { useAuth } from './auth/AuthContext.js'
import RutaProtegida from './auth/RutaProtegida.jsx'
import { quitarCarga } from './carga.js'
import InicioPage from './pages/InicioPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PremiosPage from './pages/PremiosPage.jsx'
import RuletaPage from './pages/RuletaPage.jsx'
import RegistroPage from './pages/RegistroPage.jsx'
import PersonajePage from './pages/PersonajePage.jsx'
import PrivacidadPage from './pages/PrivacidadPage.jsx'
import AlbumPage from './pages/AlbumPage.jsx'
import AvisoLegalPage from './pages/AvisoLegalPage.jsx'
import BajaPage from './pages/BajaPage.jsx'
import CuentaPage from './pages/CuentaPage.jsx'
import RecuperarPage from './pages/RecuperarPage.jsx'
import RestablecerPage from './pages/RestablecerPage.jsx'
import NuevoViajePage from './pages/NuevoViajePage.jsx'
import { InvitarPage, MusicaPage, TareasPage, VotacionesPage } from './pages/GrupoPages.jsx'
import ViajePage from './pages/ViajePage.jsx'
import GritoPage from './pages/GritoPage.jsx'
import UnirsePage from './pages/UnirsePage.jsx'

// Cada pantalla se abre desde arriba. Al volver atrás, el navegador recupera por dónde ibas,
// y al cambiar de apartado dentro de un viaje no se mueve.
function useEmpezarArriba() {
  const pantalla = useLocation()
    .pathname.replace(/\/baja\/.*/, '/baja')
    .replace(/^(\/viajes\/[^/]+)\/(?!(?:album|musica|votaciones|tareas|invitar|grito|ruleta|premios|baja)$).*/, '$1')
  const tipo = useNavigationType()
  useLayoutEffect(() => {
    if (tipo !== 'POP') window.scrollTo(0, 0)
  }, [pantalla, tipo])
}

// Al tocar una notificación con la app abierta, el service worker (public/sw.js) dice a dónde ir.
function useNotificacionTocada() {
  const navigate = useNavigate()
  useEffect(() => {
    const ir = ({ data }) => data?.ir && navigate(data.ir)
    navigator.serviceWorker?.addEventListener('message', ir)
    return () => navigator.serviceWorker?.removeEventListener('message', ir)
  }, [navigate])
}

function App() {
  const { cargando } = useAuth()
  useEffect(() => {
    if (!cargando) quitarCarga()
  }, [cargando])
  useEmpezarArriba()
  useNotificacionTocada()
  return (
    <>
      <SinConexion />
      <main>
        <Routes>
          <Route element={<RutaProtegida />}>
            <Route path="/" element={<InicioPage />} />
            <Route path="/personaje" element={<PersonajePage />} />
            <Route path="/viajes/nuevo" element={<NuevoViajePage />} />
            <Route path="/viajes/:viajeId/album" element={<AlbumPage />} />
            <Route path="/viajes/:viajeId/musica" element={<MusicaPage />} />
            <Route path="/viajes/:viajeId/votaciones" element={<VotacionesPage />} />
            <Route path="/viajes/:viajeId/tareas" element={<TareasPage />} />
            <Route path="/viajes/:viajeId/invitar" element={<InvitarPage />} />
            <Route path="/viajes/:viajeId/grito" element={<GritoPage />} />
            <Route path="/viajes/:viajeId/ruleta" element={<RuletaPage />} />
            <Route path="/viajes/:viajeId/premios" element={<PremiosPage />} />
            <Route path="/viajes/:viajeId/baja/:personaId?" element={<BajaPage />} />
            <Route path="/viajes/:viajeId/:apartado?" element={<ViajePage />} />
            <Route path="/unirse/:codigo?" element={<UnirsePage />} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegistroPage />} />
          <Route path="/recuperar" element={<RecuperarPage />} />
          <Route path="/restablecer" element={<RestablecerPage />} />
          <Route path="/cuenta" element={<CuentaPage />} />
          <Route path="/privacidad" element={<PrivacidadPage />} />
          <Route path="/aviso-legal" element={<AvisoLegalPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BarraInferior />
      <Gritos />
    </>
  )
}

export default App
