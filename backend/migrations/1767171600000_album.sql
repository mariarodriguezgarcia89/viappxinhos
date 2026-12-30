-- Up Migration

-- Álbum del viaje: fotos que ve todo el grupo, ya reducidas por la app y sin datos ocultos.
-- 'mini' es para la cuadrícula. Si alguien borra su cuenta, se van las suyas.
CREATE TABLE album (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  autora_id  uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  dia        date NOT NULL,
  pie        text CHECK (char_length(pie) BETWEEN 1 AND 140),
  datos      bytea NOT NULL,
  mini       bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX album_viaje_idx ON album (viaje_id, dia, created_at);
CREATE INDEX album_autora_idx ON album (autora_id);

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

-- Down Migration

DELETE FROM avisos WHERE tipo = 'foto_album';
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
DROP TABLE album;
