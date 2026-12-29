// La biblioteca de PDF pesa, así que solo se carga al usarla. La versión 'legacy' es la que funciona
// en móviles que no están a la última. wasmUrl: para los PDF escaneados (vite.config.js los copia).
export async function abrirPdf(archivo) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).catch((err) => {
    throw new Error('No se ha podido preparar el lector. Comprueba la conexión e inténtalo de nuevo.', { cause: err })
  })
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const wasmUrl = new URL(import.meta.env.DEV ? '/node_modules/pdfjs-dist/wasm/' : '/pdf/', window.location.href).href
  return { pdfjs, tarea: pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), wasmUrl }) }
}
