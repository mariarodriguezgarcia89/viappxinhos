// Dónde está cada sitio, con Photon (datos de OpenStreetMap). Es gratuito y pide usarlo con moderación:
// se busca de uno en uno, solo al abrir el mapa, y lo encontrado se guarda para todo el grupo.
const PHOTON = import.meta.env?.VITE_BUSCADOR_URL || 'https://photon.komoot.io/api/'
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
function pedir(parametros) {
  const respuesta = turno.then(async () => {
    const res = await fetch(`${PHOTON}?${new URLSearchParams({ limit: 1, ...parametros })}`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error('El buscador de sitios no responde')
    return (await res.json()).features?.[0] ?? null
  })
  turno = respuesta.catch(() => {}).then(() => new Promise((listo) => setTimeout(listo, ESPERA)))
  return respuesta
}

const ciudades = new Map()
// { lat, lng, nombre, caja } o null
export function buscarCiudad(ciudad) {
  if (!ciudades.has(ciudad)) {
    const busqueda = pedir({ q: ciudad }).then((lugar) => {
      if (!lugar) return null
      const [lng, lat] = lugar.geometry.coordinates
      const [oeste, norte, este, sur] = lugar.properties.extent ?? [lng, lat, lng, lat]
      return {
        lat,
        lng,
        nombre: lugar.properties.name ?? '',
        caja: [oeste - MARGEN, sur - MARGEN, este + MARGEN, norte + MARGEN],
      }
    })
    ciudades.set(ciudad, busqueda)
    busqueda.catch(() => ciudades.delete(ciudad))
  }
  return ciudades.get(ciudad)
}

// { lat, lng }, o null si no se encuentra. Falla si el buscador no responde o no conoce la ciudad:
// entonces no hay que darlo por perdido.
export async function buscarSitio(texto, nombreCiudad) {
  const ciudad = await buscarCiudad(nombreCiudad)
  if (!ciudad) throw new Error('No se encuentra la ciudad')
  const buscado = limpiar(texto, nombreCiudad, ciudad.nombre)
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
