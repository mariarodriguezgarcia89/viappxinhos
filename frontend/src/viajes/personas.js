// Alguien del viaje, también si se ha bajado de él. undefined si no se sabe quién es.
export const quienEs = (viaje, id) =>
  viaje.participantes.find((persona) => persona.id === id) ?? viaje.bajas?.find((persona) => persona.id === id)

// El grupo y, si no está ya en él, la persona de 'id': para no perder a quien reservó al editar.
export function grupoCon(viaje, id) {
  const fuera = viaje.bajas?.find((persona) => persona.id === id)
  return fuera ? [...viaje.participantes, fuera] : viaje.participantes
}
