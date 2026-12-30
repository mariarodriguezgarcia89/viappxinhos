import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/bricolage-grotesque/wght.css'
import '@fontsource-variable/figtree/wght.css'
import '@fontsource/jersey-10'
import './index.css'
import App from './App.jsx'
import { vigilarTeclado } from './teclado.js'
import AuthProvider from './auth/AuthProvider.jsx'

vigilarTeclado()
// Guarda la app para que se abra sin conexión. En desarrollo no: estorbaría.
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
