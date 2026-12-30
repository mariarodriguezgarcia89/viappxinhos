// Lo que se copia desde Spotify: a veces solo el enlace, a veces con un texto delante, y casi siempre
// con un rastreador detrás ('?si='), que se quita.
export function leerEnlace(texto) {
  const lista = texto.match(/(?:open\.spotify\.com\/(?:intl-[\w-]+\/)?playlist\/|spotify:playlist:)([A-Za-z0-9]{10,40})/)
  if (lista) return `https://open.spotify.com/playlist/${lista[1]}`
  if (/spotify\.(link|app\.link)\//.test(texto)) {
    throw new Error('Ese es un enlace corto. Ábrelo, y en Spotify pulsa «Compartir» y «Copiar enlace».')
  }
  if (/spotify/.test(texto)) throw new Error('Ese enlace no es de una lista. Abre la lista en Spotify y copia el suyo.')
  throw new Error('Pega el enlace de una lista de Spotify.')
}

// Cómo se llama la lista. Las privadas no lo dicen, y sin nombre también vale.
export async function nombreDeLista(url) {
  try {
    const respuesta = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(5000),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    const { title } = await respuesta.json()
    return typeof title === 'string' ? title.trim().slice(0, 200) || null : null
  } catch {
    return null
  }
}
