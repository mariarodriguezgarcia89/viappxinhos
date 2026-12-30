import { describe, expect, it } from 'vitest'
import { diaDeLaCamara, diaDeLaFoto, porDias } from './dia.js'

// Un JPEG mínimo con la fecha de la cámara; 'alReves' es el orden de bytes que usan muchas
function conFecha(texto, alReves = false) {
  const datos = new DataView(new ArrayBuffer(200))
  datos.setUint16(0, 0xffd8)
  datos.setUint16(2, 0xffe0) // otro trozo antes
  datos.setUint16(4, 4)
  datos.setUint16(8, 0xffe1)
  datos.setUint16(10, 150)
  datos.setUint32(12, 0x45786966)
  const tiff = 18
  datos.setUint16(tiff, alReves ? 0x4949 : 0x4d4d)
  datos.setUint32(tiff + 4, 8, alReves)
  const tabla = (donde, etiqueta, valor) => {
    datos.setUint16(donde, 1, alReves)
    datos.setUint16(donde + 2, etiqueta, alReves)
    datos.setUint32(donde + 10, valor, alReves)
  }
  tabla(tiff + 8, 0x8769, 40)
  tabla(tiff + 40, 0x9003, 80)
  ;[...texto].forEach((letra, i) => datos.setUint8(tiff + 80 + i, letra.charCodeAt(0)))
  return datos.buffer
}

describe('de qué día es una foto', () => {
  it('lee la fecha de la cámara', () => {
    expect(diaDeLaCamara(conFecha('2026:08:14 21:03:11'))).toBe('2026-08-14')
    expect(diaDeLaCamara(conFecha('2026:08:14 21:03:11', true))).toBe('2026-08-14')
  })

  it('no se atraganta con lo que no la trae', () => {
    expect(diaDeLaCamara(conFecha('0000:00:00 00:00:00'))).toBe(null)
    expect(diaDeLaCamara(conFecha('2026:08:14 21:03:11').slice(0, 60))).toBe(null)
    expect(diaDeLaCamara(new ArrayBuffer(0))).toBe(null)
    expect(diaDeLaCamara(new TextEncoder().encode('no soy una foto').buffer)).toBe(null)
  })

  it('si no, usa la del archivo, y nunca un día que no ha llegado', async () => {
    const archivo = (lastModified, contenido = 'x') => new File([contenido], 'f.jpg', { lastModified })
    expect(await diaDeLaFoto(archivo(new Date(2026, 7, 14, 0, 30).getTime()))).toBe('2026-08-14')
    expect(await diaDeLaFoto(archivo(0, conFecha('2026:08:12 10:00:00')))).toBe('2026-08-12')
    const manana = await diaDeLaFoto(archivo(Date.now() + 5 * 86400000))
    expect(Date.parse(manana)).toBeLessThanOrEqual(Date.now() + 86400000)
  })

  it('las agrupa por días del viaje', () => {
    const viaje = { fecha_inicio: '2026-08-12', fecha_fin: '2026-08-14' }
    const fotos = ['2026-08-10', '2026-08-13', '2026-08-13', '2026-08-20'].map((dia, id) => ({ id, dia }))
    expect(porDias(viaje, fotos).map(({ titulo, fotos }) => [titulo, fotos.length])).toEqual([
      ['Antes del viaje', 1],
      ['Día 2', 2],
      ['A la vuelta', 1],
    ])
  })
})
