// Qué avisos llegan también al móvil, con la app cerrada, y qué dicen. El resto (marcar algo del
// equipaje, corregir un gasto…) solo se ve al entrar: si todo sonara, se acabarían quitando.
// Los textos de dentro de la app están en frontend/src/viajes/avisos.js.
const una = (hecho, varias) => (detalle, cuantos) => (cuantos > 1 ? varias(cuantos) : hecho(detalle))

const TEXTOS = {
  union: ['grupo', () => 'se ha unido al viaje'],
  baja: ['grupo', (x, n) => (n > 1 ? `ha quitado del viaje a ${n} personas` : x ? `ha quitado del viaje a ${x}` : 'se ha bajado del viaje')],
  relevo: ['grupo', () => 'te deja al mando: ahora organizas tú el viaje'],
  parte_asumida: ['gastos', (x) => `ha repartido entre el resto la parte de ${x}`],
  viaje: ['itinerario', () => 'ha cambiado el nombre, el destino o las fechas'],
  actividad_nueva: ['itinerario', una((x) => `ha añadido «${x}» al itinerario`, (n) => `ha añadido ${n} actividades al itinerario`)],
  alojamiento_nuevo: ['reservas', una((x) => `ha añadido el alojamiento «${x}»`, (n) => `ha añadido ${n} alojamientos`)],
  alojamiento_borrado: ['reservas', una((x) => `ha borrado el alojamiento «${x}»`, (n) => `ha borrado ${n} alojamientos`)],
  transporte_nuevo: ['reservas', una((x) => `ha añadido el transporte ${x}`, (n) => `ha añadido ${n} transportes`)],
  transporte_cambiado: ['reservas', una((x) => `ha cambiado el transporte ${x}`, (n) => `ha cambiado ${n} transportes`)],
  transporte_borrado: ['reservas', una((x) => `ha borrado el transporte ${x}`, (n) => `ha borrado ${n} transportes`)],
  documento_nuevo: ['reservas', una((x) => `ha guardado «${x}» en los documentos`, (n) => `ha guardado ${n} documentos`)],
  reserva_mantenida: ['reservas', una((x) => `dice que os quedáis con «${x}»`, (n) => `dice que os quedáis con ${n} reservas`)],
  musica: ['musica', (x) => (x ? `ha puesto la música del viaje: «${x}»` : 'ha puesto la música del viaje')],
  foto_album: ['album', (x, n) => (n > 1 ? `ha subido ${n} fotos al álbum` : 'ha subido una foto al álbum')],
  gasto_nuevo: ['gastos', una((x) => `ha apuntado el gasto «${x}»`, (n) => `ha apuntado ${n} gastos`)],
  pago_nuevo: ['gastos', una((x) => `ha apuntado un pago: ${x}`, (n) => `ha apuntado ${n} pagos`)],
  equipaje_asignado: ['equipaje', una((x) => `cuenta contigo para llevar «${x}»`, (n) => `cuenta contigo para llevar ${n} cosas`)],
  tarea_asignada: ['tareas', una((x) => `cuenta contigo para «${x}»`, (n) => `cuenta contigo para ${n} tareas`)],
  ruleta_girada: ['ruleta', una((x) => `ha girado la ruleta: ${x}`, (n) => `ha girado la ruleta ${n} veces`)],
  premios_abiertos: ['premios', () => 'ha abierto los sobres: ya hay premios del viaje'],
  votacion_nueva: ['votaciones', una((x) => `pide tu voto: «${x}»`, (n) => `pide tu voto en ${n} votaciones`)],
  votacion_cambiada: ['votaciones', una((x) => `ha cambiado la votación «${x}»`, (n) => `ha cambiado ${n} votaciones`)],
  votacion_cerrada: ['votaciones', una((x) => `ha cerrado la votación «${x}»`, (n) => `ha cerrado ${n} votaciones`)],
}

// El mensaje para el móvil, o null si ese aviso no suena.
export function mensajeDe({ tipo, detalle, cuantos, viaje_id: viajeId, autora_id: autoraId, viaje, autora }) {
  if (!Object.hasOwn(TEXTOS, tipo)) return null
  const [apartado, texto] = TEXTOS[tipo]
  return {
    titulo: viaje,
    texto: `${autora} ${texto(detalle, cuantos)}`,
    ruta: `/viajes/${viajeId}/${apartado}`,
    etiqueta: `${viajeId}:${tipo}:${autoraId}`,
  }
}
