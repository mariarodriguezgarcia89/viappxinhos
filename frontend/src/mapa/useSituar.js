import { useEffect, useState } from 'react'
import { buscarSitio } from './buscar.js'

// Busca los sitios que aún no tienen punto, de uno en uno: al guardar cada uno se vuelve a pintar y toca el
// siguiente. 'sitios': [{ texto, ciudad }]; sin 'ciudad' no se busca. Devuelve el que se está buscando.
export function useSituar({ sitios, puntos, listo, guardar }) {
  const [fallidos, setFallidos] = useState([]) // el buscador no ha contestado: otra vez será
  const siguiente = listo
    ? sitios.find(({ texto, ciudad }) => ciudad && !puntos.has(texto) && !fallidos.includes(texto))
    : undefined
  const texto = siguiente?.texto
  const ciudad = siguiente?.ciudad
  useEffect(() => {
    if (!texto) return
    let cancelado = false
    buscarSitio(texto, ciudad)
      .then((punto) => (cancelado ? null : guardar(texto, punto ?? { lat: null, lng: null }, false)))
      .catch(() => {
        if (!cancelado) setFallidos((anteriores) => [...anteriores, texto])
      })
    return () => {
      cancelado = true
    }
  }, [texto, ciudad, guardar])
  return siguiente
}
