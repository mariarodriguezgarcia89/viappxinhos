import { describe, expect, it } from 'vitest'
import { leerEnlace } from './spotify.js'

const ID = '37i9dQZF1DXcBWIGoYBM5M'
const LISTA = `https://open.spotify.com/playlist/${ID}`

describe('enlace de Spotify', () => {
  it('saca la lista de lo que se pegue', () => {
    for (const texto of [
      LISTA,
      `${LISTA}?si=abc123&pt=9`,
      `  Escucha esto: https://open.spotify.com/intl-es/playlist/${ID}?si=1 `,
      `spotify:playlist:${ID}`,
    ]) {
      expect(leerEnlace(texto)).toBe(LISTA)
    }
  })

  it('explica qué pasa con lo que no vale', () => {
    expect(() => leerEnlace('https://spotify.link/abc')).toThrow('enlace corto')
    expect(() => leerEnlace(`https://open.spotify.com/track/${ID}`)).toThrow('no es de una lista')
    expect(() => leerEnlace('https://ejemplo.test')).toThrow('Pega el enlace')
    expect(() => leerEnlace('')).toThrow('Pega el enlace')
  })
})
