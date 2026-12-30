// Dónde está cada sitio, con Photon (datos de OpenStreetMap). Es gratuito y pide usarlo con moderación:
// se busca de uno en uno, solo al abrir el mapa, y lo encontrado se guarda para todo el grupo.
const PHOTON = import.meta.env?.VITE_BUSCADOR_URL || 'https://photon.komoot.io/api/'
const CIUDADES = import.meta.env?.VITE_CIUDADES_URL || 'https://geocoding-api.open-meteo.com/v1/search'
const ESPERA = 1100
const MARGEN = 0.25 // grados alrededor de la ciudad: unos 25 km

const llano = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
const palabras = (texto) => texto.match(/[\p{L}\p{N}]+/gu) ?? []

// Lo que hay que buscar dentro de la ciudad: sin su nombre («Ribeira, Oporto» daría antes con la
// «Oporto Bakery») ni «estación de tren de». Vacío si no queda nada concreto.
export function limpiar(texto, ciudad, nombreLocal = '') {
  const sobran = new Set(palabras(llano(`${ciudad} ${nombreLocal}`)).filter((palabra) => palabra.length > 2))
  return texto
    .replace(/\b(estaci[oó]n|terminal)( de)? (trenes|tren|autobuses|autob[uú]s|bus)( de)?(?![\p{L}])/giu, ' ')
    .replace(/(^|[^\p{L}])estaci[oó]n( de)?(?![\p{L}])/giu, '$1')
    .split(',')
    .map((parte) =>
      parte
        .replace(/[\p{L}\p{N}]+/gu, (palabra) => (sobran.has(llano(palabra)) ? '' : palabra))
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/(^| )(de|del|do|da|en|em|a|al)$/i, '')
        .trim(),
    )
    .filter((parte) => /[\p{L}\p{N}]/u.test(parte))
    .join(', ')
}

// Con un número de calle, Photon da la casa que más se parezca aunque la calle sea otra: mejor ninguna.
const TIPOS_DE_VIA = /^(calle|rua|avenida|plaza|praca|praza|paseo|travessa|largo|street|road|avenue|via|viale|piazza)$/
export function esLaCalle(buscado, { name = '', street = '' }) {
  if (!/\d/.test(buscado)) return true
  const deLaCalle = palabras(llano(buscado.split(',')[0])).filter(
    (palabra) => palabra.length > 3 && !/\d/.test(palabra) && !TIPOS_DE_VIA.test(palabra),
  )
  const encontrado = llano(`${name} ${street}`)
  return deLaCalle.length === 0 || deLaCalle.some((palabra) => encontrado.includes(palabra))
}

let turno = Promise.resolve()
function pedir(parametros, url = PHOTON) {
  const respuesta = turno.then(async () => {
    const res = await fetch(`${url}?${new URLSearchParams({ limit: 1, ...parametros })}`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error('El buscador de sitios no responde')
    return (await res.json()).features?.[0] ?? null
  })
  turno = respuesta.catch(() => {}).then(() => new Promise((listo) => setTimeout(listo, ESPERA)))
  return respuesta
}

// Photon no entiende los nombres en español de las ciudades de fuera («Nápoles», «Londres»), así que las
// ciudades se buscan antes en Open-Meteo, que sí. De las que se llaman igual: la que esté donde dice lo
// que va detrás de la coma; si no hay nada, la de España, y si no, la más grande.
const CIUDAD_CONOCIDA = 20000 // habitantes
export function elegirCiudad(resultados, texto) {
  const [nombre, ...donde] = texto.split(',').map((parte) => llano(parte.trim()))
  const pistas = donde.filter(Boolean)
  const habitantes = ({ population }) => population ?? 0
  const candidatas = resultados
    .filter((r) => llano(r.name) === nombre && r.feature_code?.startsWith('PPL'))
    .filter((r) => {
      const zona = llano([r.country, r.country_code, r.admin1, r.admin2, r.admin3].filter(Boolean).join(' '))
      return pistas.length === 0 || pistas.some((pista) => zona.includes(pista))
    })
    .sort((a, b) => habitantes(b) - habitantes(a))
  const enEspana = candidatas.find((r) => r.country_code === 'ES' && habitantes(r) >= CIUDAD_CONOCIDA)
  return (pistas.length === 0 && enEspana) || candidatas[0] || null
}

async function pedirCiudad(ciudad) {
  const parametros = new URLSearchParams({ name: ciudad.split(',')[0].trim(), count: 20, language: 'es' })
  const res = await fetch(`${CIUDADES}?${parametros}`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error('El buscador de ciudades no responde')
  return elegirCiudad((await res.json()).results ?? [], ciudad)
}

const recordar = (buscar) => {
  const guardadas = new Map()
  return (ciudad) => {
    if (!guardadas.has(ciudad)) {
      const busqueda = buscar(ciudad)
      guardadas.set(ciudad, busqueda)
      busqueda.catch(() => guardadas.delete(ciudad))
    }
    return guardadas.get(ciudad)
  }
}

const deLugar = (lugar) => {
  const [lng, lat] = lugar.geometry.coordinates
  const [oeste, norte, este, sur] = lugar.properties.extent ?? [lng, lat, lng, lat]
  return {
    lat,
    lng,
    nombre: lugar.properties.name ?? '',
    caja: [oeste - MARGEN, sur - MARGEN, este + MARGEN, norte + MARGEN],
  }
}

// Cómo se llama allí («Napoli»): los sitios de fuera suelen llevar ese nombre, y hay que quitarlo.
const nombreLocal = recordar(async (nombreCiudad) => {
  const { lat, lng, nombre, pais } = await buscarCiudad(nombreCiudad)
  if (!pais || pais === 'ES') return nombre
  const lugar = await pedir({ lat, lon: lng, layer: 'city', radius: 15 }, PHOTON.replace(/\/api\/?$/, '/reverse'))
  return lugar?.properties.name ?? nombre
})

// { lat, lng, nombre, caja } o null. Lo que no es una ciudad («Ribeira Sacra») se le pide a Photon.
export const buscarCiudad = recordar(async (ciudad) => {
  const encontrada = await pedirCiudad(ciudad).catch(() => null)
  if (encontrada) {
    const { latitude: lat, longitude: lng, name: nombre, country_code: pais } = encontrada
    return { lat, lng, nombre, pais, caja: [lng - MARGEN, lat - MARGEN, lng + MARGEN, lat + MARGEN] }
  }
  const lugar = await pedir({ q: ciudad })
  return lugar && deLugar(lugar)
})

// { lat, lng }, o null si no se encuentra. Falla si el buscador no responde o no conoce la ciudad:
// entonces no hay que darlo por perdido.
export async function buscarSitio(texto, nombreCiudad) {
  const ciudad = await buscarCiudad(nombreCiudad)
  if (!ciudad) throw new Error('No se encuentra la ciudad')
  const buscado = limpiar(texto, nombreCiudad, await nombreLocal(nombreCiudad).catch(() => ciudad.nombre))
  if (!buscado) return null
  const cerca = { bbox: ciudad.caja.join(','), lat: ciudad.lat, lon: ciudad.lng }
  const buscarUno = async (q) => {
    const lugar = await pedir({ q, ...cerca })
    return lugar && esLaCalle(buscado, lugar.properties) ? lugar : null
  }
  let lugar = await buscarUno(buscado)
  // Las direcciones largas a veces solo salen con la calle y el número
  const [calle] = buscado.split(',')
  if (!lugar && calle !== buscado) lugar = await buscarUno(calle)
  if (!lugar) return null
  const [lng, lat] = lugar.geometry.coordinates
  return { lat, lng }
}
