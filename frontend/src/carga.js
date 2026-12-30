// La portada que se ve mientras arranca la app está en index.html, para que salga antes de que llegue
// el código. Se queda un momento aunque todo vaya rápido: si no, sería un parpadeo.
const MINIMO = 1200 // milisegundos desde que se abre la página
const FUNDIDO = 300

export function quitarCarga() {
  const carga = document.getElementById('carga')
  if (!carga) return
  setTimeout(() => {
    carga.classList.add('fuera')
    setTimeout(() => carga.remove(), FUNDIDO)
  }, Math.max(0, MINIMO - performance.now()))
}
