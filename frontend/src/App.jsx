import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import SinConexion from './conexion/SinConexion.jsx'
import Gritos from './gritos/Gritos.jsx'
import Cerca from './mapa/Cerca.jsx'
import BarraInferior from './components/BarraInferior.jsx'
import { useAuth } from './auth/AuthContext.js'
import RutaProtegida from './auth/RutaProtegida.jsx'
import { quitarCarga } from './carga.js'
import { useRecorrido } from './recorrido.js'
import InicioPage from './pages/InicioPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PremiosPage from './pages/PremiosPage.jsx'
import RuletaPage from './pages/RuletaPage.jsx'
import RegistroPage from './pages/RegistroPage.jsx'
import RecuerdoPage from './pages/RecuerdoPage.jsx'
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
import { ConversorPage, CuentasPage, MorososPage } from './pages/GastosPages.jsx'
import ViajePage from './pages/ViajePage.jsx'
import GritoPage from './pages/GritoPage.jsx'
import UnirsePage from './pages/UnirsePage.jsx'

// La misma para todos los apartados de un viaje, y otra para cada cosa que se abre desde él
const pantallaDe = (ruta) =>
  ruta
    .replace(/\/baja\/.*/, '/baja')
    .replace(/^(\/viajes\/[^/]+)\/(?!(?:album|musica|votaciones|tareas|invitar|cuentas|morosos|conversor|grito|ruleta|premios|recuerdo|baja)$).*/, '$1')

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
  useRecorrido(pantallaDe(useLocation().pathname))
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
            <Route path="/viajes/:viajeId/cuentas" element={<CuentasPage />} />
            <Route path="/viajes/:viajeId/morosos" element={<MorososPage />} />
            <Route path="/viajes/:viajeId/conversor" element={<ConversorPage />} />
            <Route path="/viajes/:viajeId/recuerdo" element={<RecuerdoPage />} />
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
      <Cerca />
      <BarraInferior />
      <Gritos />
    </>
  )
}

export default App
