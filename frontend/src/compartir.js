// Sacar uno o varios archivos de la app: en el móvil, con el menú de compartir; en el ordenador, se descargan.
const enLista = (archivos) => [archivos].flat().filter(Boolean)
export const seComparte = (archivos) => {
  const files = enLista(archivos)
  return files.length > 0 && Boolean(navigator.canShare?.({ files }))
}

export function sacar(archivos) {
  const files = enLista(archivos)
  if (seComparte(files)) {
    navigator.share({ files }).catch(() => {}) // se ha cancelado
    return
  }
  for (const archivo of files) {
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(archivo)
    enlace.download = archivo.name
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
  }
}
