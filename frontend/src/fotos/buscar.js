// Fotos libres de lugares, de Wikimedia Commons y Wikipedia. Se piden directamente desde el navegador
// y solo al elegir foto: la elegida se guarda con el plan, así que ver el viaje no busca nada.
const COMMONS = 'https://commons.wikimedia.org/w/api.php'
const WIKIPEDIA = 'https://es.wikipedia.org/w/api.php'
const ANCHO = 960
const MAXIMO = 8
const DATOS_DE_IMAGEN = {
  prop: 'imageinfo',
  iiprop: 'url|size|extmetadata',
  iiurlwidth: ANCHO,
  iiextmetadatafilter: 'Artist|LicenseShortName',
}
const NO_ES_FOTO = /\b(map|mapa|plano|logo|escudo|bandera|flag|coat of arms|location)\b/i

// La autoría viene con HTML dentro: se queda solo el texto.
const soloTexto = (html = '') =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim()

function aFoto({ imageinfo: [imagen] }) {
  const datos = imagen.extmetadata ?? {}
  return {
    url: imagen.thumburl.split('?')[0],
    pagina: imagen.descriptionurl,
    autor: soloTexto(datos.Artist?.value).slice(0, 120) || 'Autoría en Wikimedia Commons',
    licencia: (datos.LicenseShortName?.value ?? '').slice(0, 60),
  }
}

async function consultar(api, parametros) {
  const consulta = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', ...parametros })
  const res = await fetch(`${api}?${consulta}`, { signal: AbortSignal.timeout(6000) })
  const datos = await res.json().catch(() => ({ error: true }))
  // Cuando está saturado contesta 200 con un error dentro
  if (!res.ok || datos.error) throw new Error('No se han podido buscar fotos ahora. Prueba dentro de un rato.')
  return datos.query?.pages ?? []
}

// Las apaisadas llenan mejor la tarjeta; las panorámicas muy largas y las de pie, al final.
function ordenar(paginas) {
  const encaja = ({ imageinfo: [imagen] }) => {
    const forma = imagen.width / imagen.height
    return forma > 1.2 && forma < 2.4
  }
  const fotos = paginas.filter(
    ({ title, imageinfo: [imagen] = [] }) =>
      /\.jpe?g$/i.test(title) &&
      !NO_ES_FOTO.test(title.replace(/_/g, ' ')) &&
      imagen?.thumburl &&
      imagen.width >= ANCHO &&
      imagen.descriptionurl.startsWith('https://commons.wikimedia.org/'),
  )
  return [...fotos.filter(encaja), ...fotos.filter((p) => !encaja(p))].slice(0, MAXIMO).map(aFoto)
}

const enCommons = async (texto) =>
  ordenar(
    (
      await consultar(COMMONS, {
        generator: 'search',
        gsrsearch: `${texto} filetype:bitmap`,
        gsrnamespace: 6,
        gsrlimit: 20,
        ...DATOS_DE_IMAGEN,
      })
    ).sort((a, b) => a.index - b.index),
  )

// Las del artículo con ese nombre, y primero la que lo encabeza.
async function enWikipedia(titulo) {
  const [paginas, [articulo]] = await Promise.all([
    consultar(WIKIPEDIA, { generator: 'images', titles: titulo, redirects: 1, gimlimit: 50, ...DATOS_DE_IMAGEN }),
    consultar(WIKIPEDIA, { titles: titulo, redirects: 1, prop: 'pageimages', piprop: 'name' }),
  ])
  const principal = articulo?.pageimage?.replace(/_/g, ' ')
  const esPrincipal = ({ title }) => title.slice(title.indexOf(':') + 1) === principal
  return ordenar([...paginas.filter(esPrincipal), ...paginas.filter((p) => !esPrincipal(p))])
}

// «Cena de francesinhas» → «francesinhas», «Atardecer en la ribera» → «ribera»
const sinVerbo = (texto) => texto.replace(/^\S+ (de|del|en|a|al|por|con) (la |las |el |los )?/i, '')

const enMayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1)

// Prueba cada búsqueda hasta que una dé fotos. Solo falla si han fallado todas.
async function laPrimeraConFotos(busquedas) {
  let fallo
  let contestada = false
  for (const buscar of busquedas) {
    try {
      const fotos = await buscar()
      if (fotos.length > 0) return fotos
      contestada = true
    } catch (err) {
      fallo = err
    }
  }
  if (!contestada) throw fallo
  return []
}

const guardadas = new Map()

// 'ciudad' es el destino del viaje. Sin ella, se busca el destino mismo.
export function buscarFotos(sitio, ciudad = '') {
  // «Rua das Flores, 12, Oporto»: vale con la primera parte
  const lugar = sitio.split(',')[0].trim()
  const donde = ciudad.split(',')[0].trim()
  if (!lugar) return Promise.resolve([])
  const clave = `${lugar}|${donde}`
  if (!guardadas.has(clave)) {
    const juntos = donde && !lugar.toLowerCase().includes(donde.toLowerCase()) ? `${lugar} ${donde}` : lugar
    const corto = sinVerbo(lugar)
    const articulo = () => enWikipedia(enMayuscula(lugar))
    const busqueda = laPrimeraConFotos(
      donde
        ? [
            () => enCommons(juntos),
            articulo,
            ...(corto === lugar ? [] : [() => enCommons(`${corto} ${donde}`), () => enCommons(corto)]),
          ]
        : [articulo, () => enCommons(lugar)],
    )
    guardadas.set(clave, busqueda)
    busqueda.catch(() => guardadas.delete(clave))
  }
  return guardadas.get(clave)
}
