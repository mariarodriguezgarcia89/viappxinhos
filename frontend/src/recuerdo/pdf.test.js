import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { hacerPdf } from './pdf.js'

describe('hacerPdf', () => {
  it('se abre con un lector de verdad, con sus páginas, su título y sus imágenes', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0x0a, 0x00, 0xff, 0xd9])
    const paginas = [1, 2, 3].map(() => ({ jpeg, ancho: 1240, alto: 1754 }))
    const blob = hacerPdf(paginas, 'Año nuevo en Nápoles 🎉')
    const texto = new TextDecoder('latin1').decode(await blob.arrayBuffer())
    // La tabla apunta justo a cada objeto: si no, el lector la rehace por su cuenta y no nos enteraríamos
    const sitios = [...texto.matchAll(/^(\d{10}) 00000 n $/gm)].map(([, sitio]) => Number(sitio))
    expect(sitios).toHaveLength(12)
    sitios.forEach((sitio, i) => expect(texto.slice(sitio)).toMatch(new RegExp(`^${i + 1} 0 obj`)))
    expect(texto.slice(Number(texto.match(/startxref\n(\d+)/)[1]))).toMatch(/^xref/)

    const pdf = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise
    expect(pdf.numPages).toBe(3)
    expect((await pdf.getMetadata()).info.Title).toBe('Año nuevo en Nápoles 🎉')
  })
})
