-- Up Migration

-- Entradas, seguros y demás papeles del viaje. Con solo_para, no los ve nadie más del grupo.
CREATE TABLE documentos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  solo_para  uuid REFERENCES usuarias (id) ON DELETE CASCADE,
  clase      text NOT NULL CHECK (clase IN ('entrada', 'seguro', 'otro')),
  nombre     text NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 60),
  tipo       text NOT NULL CHECK (tipo IN ('application/pdf', 'image/jpeg')),
  datos      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX documentos_viaje_idx ON documentos (viaje_id, created_at);
CREATE INDEX documentos_solo_para_idx ON documentos (solo_para);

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

-- Down Migration

DELETE FROM avisos WHERE tipo = 'documento_nuevo';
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
  'ruleta_girada', 'premios_abiertos'
));
DROP TABLE documentos;
