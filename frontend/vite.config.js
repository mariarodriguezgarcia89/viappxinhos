import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const PDF = 'node_modules/pdfjs-dist/wasm'
const DE_PDF = ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm']
const SUELTOS = ['/', '/manifest.webmanifest', '/favicon.svg', '/corazon-192.png', '/logo.svg', '/carga.png']

// Apunta en el service worker qué archivos hay que guardar para abrir la app sin conexión, y copia lo
// que necesita el lector de PDF.
function sinConexion() {
  let salida
  return {
    name: 'sin-conexion',
    apply: 'build',
    configResolved: (config) => {
      salida = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      mkdirSync(path.join(salida, 'pdf'), { recursive: true })
      for (const archivo of DE_PDF) copyFileSync(path.join(PDF, archivo), path.join(salida, 'pdf', archivo))
      const archivos = [
        ...SUELTOS,
        ...DE_PDF.map((archivo) => `/pdf/${archivo}`),
        ...readdirSync(path.join(salida, 'assets')).filter((archivo) => !archivo.endsWith('.woff')).map((archivo) => `/assets/${archivo}`),
      ]
      const version = createHash('sha256')
        .update(readFileSync(path.join(salida, 'index.html')))
        .update(archivos.join())
        .digest('hex')
        .slice(0, 12)
      const sw = path.join(salida, 'sw.js')
      const antes = readFileSync(sw, 'utf8')
      const despues = antes
        .replace('const ARCHIVOS = []', `const ARCHIVOS = ${JSON.stringify(archivos)}`)
        .replace("const VERSION = ''", `const VERSION = '${version}'`)
      if (despues === antes) throw new Error('sw.js ha cambiado: no se sabe dónde poner los archivos')
      writeFileSync(sw, despues)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sinConexion()],
})
