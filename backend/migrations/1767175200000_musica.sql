-- Up Migration

-- La lista de Spotify del viaje: { url, titulo }
ALTER TABLE viajes ADD COLUMN musica jsonb;

ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo', 'reserva_mantenida',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado', 'equipaje_asignado',
  'tarea_nueva', 'tarea_marcada', 'tarea_desmarcada', 'tarea_borrada', 'tarea_asignada',
  'votacion_nueva', 'votacion_cerrada', 'votacion_borrada',
  'ruleta_girada', 'premios_abiertos', 'documento_nuevo',
  'baja', 'relevo', 'parte_asumida', 'foto_album', 'musica'
));

-- Down Migration

DELETE FROM avisos WHERE tipo = 'musica';
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo', 'reserva_mantenida',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado', 'equipaje_asignado',
  'tarea_nueva', 'tarea_marcada', 'tarea_desmarcada', 'tarea_borrada', 'tarea_asignada',
  'votacion_nueva', 'votacion_cerrada', 'votacion_borrada',
  'ruleta_girada', 'premios_abiertos', 'documento_nuevo',
  'baja', 'relevo', 'parte_asumida', 'foto_album'
));
ALTER TABLE viajes DROP COLUMN musica;
