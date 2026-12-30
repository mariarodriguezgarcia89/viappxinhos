// Textos de las notificaciones y a qué apartado del viaje llevan.
import { APARTADOS } from './apartados.js'
import { SECCIONES } from './secciones.js'

const una = (hecho, varias) => ({ detalle, cuantos }) => (cuantos > 1 ? varias(cuantos) : hecho(detalle))

const AVISOS = {
  union: { apartado: 'grupo', texto: () => 'se ha unido al viaje' },
  baja: {
    apartado: 'grupo',
    texto: ({ detalle, cuantos }) => {
      if (cuantos > 1) return `ha quitado del viaje a ${cuantos} personas`
      return detalle ? `ha quitado del viaje a ${detalle}` : 'se ha bajado del viaje'
    },
  },
  relevo: { apartado: 'grupo', texto: () => 'te deja al mando: ahora organizas tú el viaje' },
  parte_asumida: { apartado: 'gastos', texto: ({ detalle }) => `ha repartido entre el resto la parte de ${detalle}` },
  viaje: { apartado: 'itinerario', texto: () => 'ha cambiado el nombre, el destino o las fechas' },
  actividad_nueva: {
    apartado: 'itinerario',
    texto: una((x) => `ha añadido «${x}» al itinerario`, (n) => `ha añadido ${n} actividades al itinerario`),
  },
  actividad_cambiada: {
    apartado: 'itinerario',
    texto: una((x) => `ha cambiado «${x}» en el itinerario`, (n) => `ha cambiado ${n} actividades del itinerario`),
  },
  actividad_borrada: {
    apartado: 'itinerario',
    texto: una((x) => `ha borrado «${x}» del itinerario`, (n) => `ha borrado ${n} actividades del itinerario`),
  },
  alojamiento_nuevo: {
    apartado: 'reservas',
    texto: una((x) => `ha añadido el alojamiento «${x}»`, (n) => `ha añadido ${n} alojamientos`),
  },
  alojamiento_cambiado: {
    apartado: 'reservas',
    texto: una((x) => `ha cambiado el alojamiento «${x}»`, (n) => `ha cambiado ${n} alojamientos`),
  },
  alojamiento_borrado: {
    apartado: 'reservas',
    texto: una((x) => `ha borrado el alojamiento «${x}»`, (n) => `ha borrado ${n} alojamientos`),
  },
  transporte_nuevo: {
    apartado: 'reservas',
    texto: una((x) => `ha añadido el transporte ${x}`, (n) => `ha añadido ${n} transportes`),
  },
  transporte_cambiado: {
    apartado: 'reservas',
    texto: una((x) => `ha cambiado el transporte ${x}`, (n) => `ha cambiado ${n} transportes`),
  },
  transporte_borrado: {
    apartado: 'reservas',
    texto: una((x) => `ha borrado el transporte ${x}`, (n) => `ha borrado ${n} transportes`),
  },
  billete_nuevo: {
    apartado: 'reservas',
    texto: una((x) => `ha subido un billete de ${x}`, (n) => `ha subido ${n} billetes`),
  },
  documento_nuevo: {
    apartado: 'reservas',
    texto: una((x) => `ha guardado «${x}» en los documentos`, (n) => `ha guardado ${n} documentos`),
  },
  musica: {
    apartado: 'musica',
    texto: ({ detalle }) => (detalle ? `ha puesto la música del viaje: «${detalle}»` : 'ha puesto la música del viaje'),
  },
  foto_album: {
    apartado: 'album',
    texto: ({ cuantos }) => (cuantos > 1 ? `ha subido ${cuantos} fotos al álbum` : 'ha subido una foto al álbum'),
  },
  reserva_mantenida: {
    apartado: 'reservas',
    texto: una((x) => `dice que os quedáis con «${x}»`, (n) => `dice que os quedáis con ${n} reservas`),
  },
  gasto_nuevo: {
    apartado: 'gastos',
    texto: una((x) => `ha apuntado el gasto «${x}»`, (n) => `ha apuntado ${n} gastos`),
  },
  gasto_cambiado: {
    apartado: 'gastos',
    texto: una((x) => `ha cambiado el gasto «${x}»`, (n) => `ha cambiado ${n} gastos`),
  },
  gasto_borrado: {
    apartado: 'gastos',
    texto: una((x) => `ha borrado el gasto «${x}»`, (n) => `ha borrado ${n} gastos`),
  },
  pago_nuevo: {
    apartado: 'gastos',
    texto: una((x) => `ha apuntado un pago: ${x}`, (n) => `ha apuntado ${n} pagos`),
  },
  equipaje_nuevo: {
    apartado: 'equipaje',
    texto: una((x) => `ha añadido «${x}» al equipaje`, (n) => `ha añadido ${n} cosas al equipaje`),
  },
  equipaje_marcado: {
    apartado: 'equipaje',
    texto: una((x) => `ha marcado «${x}» como listo`, (n) => `ha marcado ${n} cosas del equipaje como listas`),
  },
  equipaje_desmarcado: {
    apartado: 'equipaje',
    texto: una((x) => `ha desmarcado «${x}» en el equipaje`, (n) => `ha desmarcado ${n} cosas del equipaje`),
  },
  equipaje_borrado: {
    apartado: 'equipaje',
    texto: una((x) => `ha quitado «${x}» del equipaje`, (n) => `ha quitado ${n} cosas del equipaje`),
  },
  equipaje_asignado: {
    apartado: 'equipaje',
    texto: una((x) => `cuenta contigo para llevar «${x}»`, (n) => `cuenta contigo para llevar ${n} cosas`),
  },
  tarea_nueva: {
    apartado: 'tareas',
    texto: una((x) => `ha añadido la tarea «${x}»`, (n) => `ha añadido ${n} tareas`),
  },
  tarea_marcada: {
    apartado: 'tareas',
    texto: una((x) => `ha marcado la tarea «${x}» como hecha`, (n) => `ha marcado ${n} tareas como hechas`),
  },
  tarea_desmarcada: {
    apartado: 'tareas',
    texto: una((x) => `ha desmarcado la tarea «${x}»`, (n) => `ha desmarcado ${n} tareas`),
  },
  tarea_asignada: {
    apartado: 'tareas',
    texto: una((x) => `cuenta contigo para «${x}»`, (n) => `cuenta contigo para ${n} tareas`),
  },
  tarea_borrada: {
    apartado: 'tareas',
    texto: una((x) => `ha quitado la tarea «${x}»`, (n) => `ha quitado ${n} tareas`),
  },
  ruleta_girada: {
    apartado: 'ruleta',
    texto: una((x) => `ha girado la ruleta: ${x}`, (n) => `ha girado la ruleta ${n} veces`),
  },
  premios_abiertos: { apartado: 'premios', texto: () => 'ha abierto los sobres: ya hay premios del viaje' },
  votacion_nueva: {
    apartado: 'votaciones',
    texto: una((x) => `pide tu voto: «${x}»`, (n) => `pide tu voto en ${n} votaciones`),
  },
  votacion_cambiada: {
    apartado: 'votaciones',
    texto: una((x) => `ha cambiado la votación «${x}»`, (n) => `ha cambiado ${n} votaciones`),
  },
  votacion_cerrada: {
    apartado: 'votaciones',
    texto: una((x) => `ha cerrado la votación «${x}»`, (n) => `ha cerrado ${n} votaciones`),
  },
  votacion_borrada: {
    apartado: 'votaciones',
    texto: una((x) => `ha borrado la votación «${x}»`, (n) => `ha borrado ${n} votaciones`),
  },
}
// Por si la API estrena un tipo antes que la web
const OTRO = { apartado: 'itinerario', texto: () => 'ha hecho un cambio' }

export const textoAviso = (aviso) => (AVISOS[aviso.tipo] ?? OTRO).texto(aviso)
export const apartadoAviso = (aviso) => (AVISOS[aviso.tipo] ?? OTRO).apartado
export const iconoAviso = (aviso) => (APARTADOS[apartadoAviso(aviso)] ?? SECCIONES[apartadoAviso(aviso)]).icono

// Los cambios del viaje se ven en la cabecera, que está en todos los apartados.
export const seVeEn = (aviso, viajeId, apartado) =>
  aviso.viaje_id === viajeId &&
  (aviso.tipo === 'viaje' ? Object.hasOwn(APARTADOS, apartado) : apartadoAviso(aviso) === apartado)
