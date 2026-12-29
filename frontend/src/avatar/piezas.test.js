import { describe, expect, it } from 'vitest'
import { CAMBIOS, A_ELEGIR } from './cambios.js'
import { AVATAR_INICIAL, PARTES, VISTAS, avatarAlAzar, completar, dibujar } from './piezas.js'

const grupos = PARTES.flatMap((parte) => parte.grupos)

describe('personaje', () => {
  it('cada parte guardada se puede elegir, y la inicial existe', () => {
    expect(grupos.map(({ clave }) => clave).sort()).toEqual(Object.keys(AVATAR_INICIAL).sort())
    for (const { clave, opciones } of grupos) expect(opciones.map(({ id }) => id)).toContain(AVATAR_INICIAL[clave])
  })

  // El servidor solo admite letras en el nombre de cada pieza
  it('los nombres internos valen para el servidor', () => {
    for (const { id } of grupos.flatMap(({ opciones }) => opciones)) expect(id).toMatch(/^[a-zA-Z]{1,20}$/)
  })

  it('todas las piezas se dibujan, y cambian algo', () => {
    for (const { clave, opciones, vista } of grupos.filter((grupo) => grupo.vista)) {
      const base = { ...AVATAR_INICIAL, equipaje: 'nada', ...(clave === 'mechas' && { pelo: 'largo' }) }
      const dibujos = opciones.map(({ id }) => JSON.stringify(dibujar({ ...base, [clave]: id }, { vista }).dibujo))
      expect(new Set(dibujos).size, clave).toBe(opciones.length)
    }
  })

  it('los trazos no llevan números rotos', () => {
    for (let i = 0; i < 20; i += 1) {
      const { dibujo } = dibujar(avatarAlAzar(), { vista: 'cuerpo', paso: i / 20 })
      expect(JSON.stringify(dibujo)).not.toMatch(/NaN|undefined|null/)
    }
  })

  it('un personaje de la versión anterior se completa con lo nuevo', () => {
    const antiguo = { piel: 'morena', pelo: 'trenzas', sobra: 'x' }
    expect(completar(antiguo)).toEqual({ ...AVATAR_INICIAL, piel: 'morena', pelo: 'trenzas' })
    expect(dibujar(antiguo, { vista: 'cuerpo' }).dibujo.length).toBeGreaterThan(5)
    expect(VISTAS.cuerpo.alto).toBe(244)
  })

  it('cada cosa del viaje se nota en el retrato y no rompe el dibujo', () => {
    for (const piel of ['porcelana', 'oscura']) {
      const base = { ...AVATAR_INICIAL, piel }
      const dibujos = [[], ...Object.keys(CAMBIOS).map((id) => [id])].map((cambios) => JSON.stringify(dibujar(base, { cambios }).dibujo))
      expect(new Set(dibujos).size).toBe(Object.keys(CAMBIOS).length + 1)
      expect(dibujos.join()).not.toMatch(/NaN|undefined|null/)
    }
    expect(A_ELEGIR.every((id) => Object.hasOwn(CAMBIOS, id))).toBe(true)
    expect(dibujar({}, { cambios: ['no existe'] })).toEqual(dibujar({}))
  })
})
