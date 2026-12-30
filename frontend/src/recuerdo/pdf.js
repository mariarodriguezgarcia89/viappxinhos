// Un PDF con una imagen por página. Es tan simple que no merece una biblioteca: cada JPEG va tal cual
// y al final, una tabla con dónde empieza cada objeto.
const A4 = [595.28, 841.89]

const enHex = (texto) => {
  let hex = 'FEFF'
  for (let i = 0; i < texto.length; i++) hex += texto.charCodeAt(i).toString(16).padStart(4, '0')
  return `<${hex.toUpperCase()}>`
}

// 'paginas': [{ jpeg: Uint8Array, ancho, alto }], todas con las proporciones de un A4
export function hacerPdf(paginas, titulo) {
  const trozos = []
  const donde = []
  let largo = 0
  const poner = (trozo) => {
    const bytes = typeof trozo === 'string' ? new TextEncoder().encode(trozo) : trozo
    trozos.push(bytes)
    largo += bytes.length
  }
  const objeto = (numero, cabecera, datos) => {
    donde[numero] = largo
    poner(`${numero} 0 obj\n${cabecera}\n`)
    if (datos) {
      poner('stream\n')
      poner(datos)
      poner('\nendstream\n')
    }
    poner('endobj\n')
  }

  poner('%PDF-1.4\n')
  poner(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])) // avisa de que lleva datos binarios
  const deLaPagina = (i) => 4 + i * 3
  const [w, h] = A4
  objeto(1, '<< /Type /Catalog /Pages 2 0 R /Lang (es-ES) >>')
  objeto(2, `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => `${deLaPagina(i)} 0 R`).join(' ')}] >>`)
  objeto(3, `<< /Title ${enHex(titulo)} >>`)
  paginas.forEach(({ jpeg, ancho, alto }, i) => {
    const n = deLaPagina(i)
    objeto(
      n,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${n + 1} 0 R /Resources << /XObject << /Hoja ${n + 2} 0 R >> >> >>`,
    )
    const pinta = new TextEncoder().encode(`${w} 0 0 ${h} 0 0 cm /Hoja Do`)
    objeto(n + 1, `<< /Length ${pinta.length} >>`, pinta)
    objeto(
      n + 2,
      `<< /Type /XObject /Subtype /Image /Width ${ancho} /Height ${alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
      jpeg,
    )
  })
  const tabla = largo
  const filas = donde.slice(1).map((sitio) => `${String(sitio).padStart(10, '0')} 00000 n \n`)
  poner(`xref\n0 ${donde.length}\n0000000000 65535 f \n${filas.join('')}`)
  poner(`trailer\n<< /Size ${donde.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${tabla}\n%%EOF\n`)
  return new Blob(trozos, { type: 'application/pdf' })
}
