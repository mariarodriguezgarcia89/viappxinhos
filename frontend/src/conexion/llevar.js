import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import { haTerminado } from '../viajes/fechas.js'
import { borrar, guardadasBajo, guardar, leer } from './guardado.js'

const CADA = 5 * 60 * 1000
const PRONTO = 14 * 24 * 60 * 60 * 1000
const LISTAS = ['actividades', 'coordenadas', 'alojamientos', 'transportes', 'documentos', 'album', 'gastos', 'equipaje', 'tareas', 'votaciones', 'ruleta', 'premios']
const enCurso = new Map()

const marca = (id) => `/viajes/${id}/listo`

// De pocas en pocas, para no acaparar la conexión mientras se usa la app
async function porTandas(rutas, pedirUna) {
  const respuestas = []
  for (let i = 0; i < rutas.length; i += 3) respuestas.push(...(await Promise.all(rutas.slice(i, i + 3).map(pedirUna))))
  return respuestas
}

// Baja un viaje entero, con sus billetes y documentos. 'pedir' ya guarda todo lo que lee.
async function bajar(pedir, id) {
  const base = `/viajes/${id}`
  const listas = await porTandas([base, ...LISTAS.map((lista) => `${base}/${lista}`)], (ruta) => pedir(ruta, { fresco: true }))
  const { transportes, documentos, fotos } = Object.assign({}, ...listas)
  const archivos = [
    ...transportes.flatMap((t) => t.billetes.map((billete) => `${base}/transportes/${t.id}/billetes/${billete.id}`)),
    ...documentos.map((documento) => `${base}/documentos/${documento.id}`),
  ]
  // Del álbum no se baja nada de antemano, que pesa: solo se quitan las que se han borrado
  const delAlbum = fotos.flatMap(({ id: foto }) => [`${base}/album/${foto}`, `${base}/album/${foto}/mini`])
  const borradas = (await guardadasBajo(`${base}/album/`)).filter((ruta) => !delAlbum.includes(ruta))
  await Promise.all(borradas.map(borrar))
  // Los archivos no cambian nunca: se bajan una vez y se quitan cuando se borran
  const guardados = (await guardadasBajo(base)).filter((ruta) => /\/(billetes|documentos)\/./.test(ruta))
  await Promise.all(guardados.filter((ruta) => !archivos.includes(ruta)).map(borrar))
  await porTandas(
    archivos.filter((ruta) => !guardados.includes(ruta)),
    (ruta) => pedir(ruta, { fresco: true, comoBlob: true }),
  )
  await guardar(marca(id), {})
  navigator.storage?.persist?.().catch(() => {})
}

async function llevar(pedir, id) {
  const copia = await leer(marca(id))
  if (copia && Date.now() - new Date(copia.cuando) < CADA) return
  if (!enCurso.has(id)) enCurso.set(id, bajar(pedir, id).finally(() => enCurso.delete(id)))
  await enCurso.get(id)
}

// Al abrir un viaje que no ha terminado se guarda entero. Devuelve si ya está listo para verlo sin conexión.
export function useLlevar(viaje) {
  const { pedir } = useAuth()
  const [listo, setListo] = useState(false)
  const id = viaje && !haTerminado(viaje) ? viaje.id : null
  useEffect(() => {
    if (!id) return
    let cancelado = false
    llevar(pedir, id)
      .catch(() => {}) // sin conexión: vale lo de la última vez
      .then(() => leer(marca(id)))
      .then((copia) => !cancelado && setListo(Boolean(copia)))
    return () => {
      cancelado = true
    }
  }, [pedir, id])
  return listo
}

// En el inicio se preparan los dos próximos viajes, si son dentro de poco.
export function useLlevarProximos(viajes) {
  const { pedir } = useAuth()
  useEffect(() => {
    const pronto = viajes?.filter((viaje) => !haTerminado(viaje) && new Date(viaje.fecha_inicio) - Date.now() < PRONTO) ?? []
    ;(async () => {
      for (const { id } of pronto.slice(0, 2)) await llevar(pedir, id)
    })().catch(() => {})
  }, [pedir, viajes])
}
