import { describe, expect, it } from 'vitest'
import { planesDelDia } from './fechas.js'

describe('planes de un día', () => {
  it('junta transportes y actividades por hora, y deja al final lo que no la tiene', () => {
    const actividades = [
      { id: 'sin hora', fecha: '2027-01-02', hora: null },
      { id: 'quedar', fecha: '2027-01-02', hora: '06:15' },
      { id: 'comer', fecha: '2027-01-02', hora: '14:00' },
      { id: 'otro día', fecha: '2027-01-03', hora: '09:00' },
    ]
    const transportes = [{ id: 'avión', fecha_salida: '2027-01-02', hora_salida: '08:05' }]
    const ids = planesDelDia('2027-01-02', actividades, transportes).map((plan) => (plan.actividad ?? plan.transporte).id)
    expect(ids).toEqual(['quedar', 'avión', 'comer', 'sin hora'])
  })
})
