// La voz de robot de los gritos: la que trae cada dispositivo para leer en voz alta.
const ESPERA_VOCES = 1000
const ESPERA_ARRANQUE = 2500 // algunos navegadores, si no dejan hablar, se callan sin avisar
const MAXIMO = 20000

const altavoz = globalThis.speechSynthesis
let actual = null // hay navegadores que cortan la frase si nadie guarda el objeto

export const hayVoz = Boolean(altavoz)

// Siempre el mismo número para la misma persona: así cada cual tiene su voz.
export const numeroDe = (id) => [...String(id)].reduce((suma, letra) => (suma * 31 + letra.codePointAt(0)) % 9973, 7)

// Mejor las del propio dispositivo: suenan más a robot que las de internet, y van sin conexión.
export function elegirVoz(voces, numero) {
  const idioma = (voz) => voz.lang.replace('_', '-').toLowerCase()
  const espanolas = voces.filter((voz) => idioma(voz).startsWith('es'))
  const grupos = [
    espanolas.filter((voz) => voz.localService && idioma(voz) === 'es-es'),
    espanolas.filter((voz) => voz.localService),
    espanolas,
  ]
  const elegibles = grupos.find((grupo) => grupo.length > 0)
  return elegibles ? elegibles[numero % elegibles.length] : null
}
export const tonoDe = (numero) => 0.6 + (numero % 9) / 10 // de grave (0,6) a pito (1,4)

// La primera vez, el navegador puede tardar en decir qué voces tiene
function voces() {
  const lista = altavoz.getVoices()
  if (lista.length > 0) return lista
  return new Promise((listo) => {
    const acabar = () => listo(altavoz.getVoices())
    altavoz.addEventListener?.('voiceschanged', acabar, { once: true })
    setTimeout(acabar, ESPERA_VOCES)
  })
}

export function callar() {
  actual = null
  if (altavoz?.speaking || altavoz?.pending) altavoz.cancel()
}

// Lee el texto y dice si se ha podido. Sin haber tocado antes la pantalla, los navegadores no dejan
// que una página suene: entonces devuelve false, y hay que ofrecer un botón.
export async function hablar(texto, quien) {
  if (!altavoz) return false
  callar()
  // Sin 'await' si ya se saben: en iPhone hay que hablar en el mismo toque
  const lista = altavoz.getVoices()
  const disponibles = lista.length > 0 ? lista : await voces()
  const numero = numeroDe(quien)
  const frase = new SpeechSynthesisUtterance(texto)
  const voz = elegirVoz(disponibles, numero)
  frase.lang = voz?.lang ?? 'es-ES'
  if (voz) frase.voice = voz
  frase.pitch = tonoDe(numero)
  frase.rate = 0.95
  actual = frase
  return new Promise((resolver) => {
    let arranque, tope
    const acabar = (bien) => {
      clearTimeout(arranque)
      clearTimeout(tope)
      resolver(bien)
    }
    const rendirse = () => {
      if (actual === frase) callar()
      acabar(false)
    }
    arranque = setTimeout(rendirse, ESPERA_ARRANQUE)
    frase.onstart = () => {
      clearTimeout(arranque)
      tope = setTimeout(rendirse, MAXIMO)
    }
    frase.onend = () => acabar(true)
    frase.onerror = () => acabar(false)
    altavoz.speak(frase)
  })
}
