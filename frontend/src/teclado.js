const MARGEN = 16

// En el móvil, el teclado puede tapar el campo donde se escribe. El navegador suele apartarlo, pero
// no siempre: al final de la página no queda sitio para subir, y al pasar de un campo a otro con el
// teclado abierto. Aquí se deja hueco abajo (--teclado, en index.css) y se sube lo justo.
export function vigilarTeclado() {
  const vista = window.visualViewport
  if (!vista) return

  function ajustar() {
    if (vista.scale > 1.01) return // con la página ampliada a mano no se toca nada
    const tapado = Math.max(0, Math.round(window.innerHeight - vista.height))
    const abierto = tapado > 100 // menos que eso son las barras del navegador
    document.documentElement.style.setProperty('--teclado', abierto ? `${tapado}px` : '0px')

    document.documentElement.toggleAttribute('data-teclado', abierto) // esconde la barra inferior

    const campo = document.activeElement
    if (!abierto || !campo?.matches('input, textarea, select')) return
    const { top, bottom } = campo.getBoundingClientRect()
    const fondo = vista.offsetTop + vista.height
    if (bottom + MARGEN > fondo) window.scrollBy(0, Math.min(bottom + MARGEN - fondo, top - vista.offsetTop - MARGEN))
  }

  vista.addEventListener('resize', ajustar)
  // Un momento después, cuando el navegador ya ha hecho su propio desplazamiento
  document.addEventListener('focusin', () => setTimeout(ajustar, 300))
  document.addEventListener('focusout', () => setTimeout(ajustar, 300))
}
