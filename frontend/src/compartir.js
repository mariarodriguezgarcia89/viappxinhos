// Sacar un archivo de la app: en el móvil, con el menú de compartir; en el ordenador, se descarga.
export const seComparte = (archivo) => Boolean(archivo && navigator.canShare?.({ files: [archivo] }))

export function sacar(archivo) {
  if (seComparte(archivo)) {
    navigator.share({ files: [archivo] }).catch(() => {}) // se ha cancelado
    return
  }
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(archivo)
  enlace.download = archivo.name
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
}
