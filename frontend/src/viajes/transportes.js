// Los mismos tipos que admite la API. 'numero' es cómo se llama en cada uno y 'donde', de dónde sale.
export const TRANSPORTES = {
  avion: { nombre: 'Avión', icono: 'avion', numero: 'Vuelo', donde: 'Terminal o aeropuerto' },
  tren: { nombre: 'Tren', icono: 'tren', numero: 'Tren', donde: 'Estación de salida' },
  autobus: { nombre: 'Autobús', icono: 'autobus', numero: 'Línea', donde: 'Dónde se coge' },
  barco: { nombre: 'Barco', icono: 'barco', numero: 'Barco', donde: 'Muelle de salida' },
  coche: { nombre: 'Coche', icono: 'coche', numero: 'Matrícula', donde: 'Dónde quedamos' },
  otro: { nombre: 'Otro', icono: 'pin', numero: 'Número', donde: 'Dónde se coge' },
}

// Google Maps con los horarios del transporte público, desde donde esté cada cual.
export const comoLlegar = (sitio, ciudad = '') => {
  const donde = ciudad.split(',')[0].trim()
  const destino = donde && !sitio.toLowerCase().includes(donde.toLowerCase()) ? `${sitio}, ${donde}` : sitio
  return `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${encodeURIComponent(destino)}`
}
