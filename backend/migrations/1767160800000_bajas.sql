-- Up Migration

-- Quién se ha bajado de cada viaje. Sirve para saber de quién es un gasto o una reserva, y para que el
-- grupo decida qué hace con lo que deja. Si vuelve al viaje, la fila se borra.
CREATE TABLE bajas (
  viaje_id    uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  usuaria_id  uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  transportes uuid[] NOT NULL DEFAULT '{}', -- en los que iba
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (viaje_id, usuaria_id)
);
CREATE INDEX bajas_usuaria_idx ON bajas (usuaria_id);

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
  'baja', 'relevo', 'parte_asumida'
));

-- Down Migration

DELETE FROM avisos WHERE tipo IN ('baja', 'relevo', 'parte_asumida');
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
  'ruleta_girada', 'premios_abiertos', 'documento_nuevo'
));
DROP TABLE bajas;
