import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Por dónde se ha pasado: la altura a la que se dejó cada pantalla y qué había en cada paso del
// historial. Está en sessionStorage para que aguante si se recarga la página.
const CLAVE = 'viappxinhos.recorrido'
const PACIENCIA = 6000 // lo que puede tardar en cargar lo que había

function leer() {
  try {
    return { alturas: {}, pasos: {}, ...JSON.parse(sessionStorage.getItem(CLAVE)) }
  } catch {
    return { alturas: {}, pasos: {} }
  }
}
const recorrido = leer()

const paso = () => window.history.state?.idx ?? 0

// Si se ha llegado desde esa pantalla, lo suyo es volver atrás y no abrirla otra vez.
// De un viaje vale cualquiera de sus apartados.
export function vieneDe(ruta) {
  const anterior = paso() > 0 ? recorrido.pasos[paso() - 1] : undefined
  return anterior === ruta || Boolean(ruta !== '/' && anterior?.startsWith(`${ruta}/`))
}

// Baja hasta donde se estaba, en cuanto lo que se está cargando ocupa lo suficiente.
function recuperar(altura) {
  const fin = new AbortController()
  const intentar = () => {
    window.scrollTo(0, altura)
    if (Math.abs(window.scrollY - altura) <= 1) fin.abort()
  }
  const vigia = new ResizeObserver(intentar)
  const reloj = setTimeout(() => fin.abort(), PACIENCIA)
  fin.signal.addEventListener('abort', () => {
    vigia.disconnect()
    clearTimeout(reloj)
  })
  // Si alguien se mueve por su cuenta, no se le lleva la contraria
  for (const gesto of ['wheel', 'touchstart', 'keydown']) {
    window.addEventListener(gesto, () => fin.abort(), { signal: fin.signal, passive: true })
  }
  vigia.observe(document.body)
  intentar()
  return () => fin.abort()
}

// Cada pantalla se abre desde arriba, y al volver atrás se sigue por donde se iba. 'pantalla' no
// cambia al pasar de un apartado a otro dentro de un viaje, y entonces no se mueve.
export function useRecorrido(pantalla) {
  const { key, pathname } = useLocation()
  const tipo = useNavigationType()
  const actual = useRef(key)
  const comoLlega = useRef(tipo)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    const apuntar = () => {
      recorrido.alturas[actual.current] = window.scrollY
    }
    const guardar = () => sessionStorage.setItem(CLAVE, JSON.stringify(recorrido))
    window.addEventListener('scroll', apuntar, { passive: true })
    window.addEventListener('pagehide', guardar)
    return () => {
      window.removeEventListener('scroll', apuntar)
      window.removeEventListener('pagehide', guardar)
    }
  }, [])

  useLayoutEffect(() => {
    actual.current = key
    comoLlega.current = tipo
    recorrido.pasos[paso()] = pathname
    recorrido.alturas[key] ??= tipo === 'REPLACE' ? window.scrollY : 0
  }, [key, pathname, tipo])

  useLayoutEffect(() => {
    if (comoLlega.current === 'POP') return recuperar(recorrido.alturas[actual.current] ?? 0)
    window.scrollTo(0, 0)
    recorrido.alturas[actual.current] = 0
  }, [pantalla])
}
