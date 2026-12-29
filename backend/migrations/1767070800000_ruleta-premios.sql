-- Up Migration

-- Lo que ha ido saliendo en la ruleta: a quién le tocó qué. Lo sortea el servidor.
CREATE TABLE tiradas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  autora_id  uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  elegida_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  texto      text NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 60),
  entre      smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tiradas_viaje_idx ON tiradas (viaje_id, created_at DESC);
CREATE INDEX tiradas_autora_idx ON tiradas (autora_id);
CREATE INDEX tiradas_elegida_idx ON tiradas (elegida_id);

-- Premios del viaje: cada persona vota a una por premio, en secreto, desde el último día.
CREATE TABLE votos_premios (
  viaje_id   uuid NOT NULL,
  premio     text NOT NULL CHECK (premio IN
    ('tarde', 'queja', 'restaurante', 'perdida', 'siesta', 'maleta', 'ronda', 'alma')),
  usuaria_id uuid NOT NULL,
  votada_id  uuid NOT NULL,
  PRIMARY KEY (viaje_id, premio, usuaria_id),
  FOREIGN KEY (viaje_id, usuaria_id) REFERENCES participantes (viaje_id, usuaria_id) ON DELETE CASCADE,
  FOREIGN KEY (viaje_id, votada_id) REFERENCES participantes (viaje_id, usuaria_id) ON DELETE CASCADE
);
CREATE INDEX votos_premios_usuaria_idx ON votos_premios (viaje_id, usuaria_id);
CREATE INDEX votos_premios_votada_idx ON votos_premios (viaje_id, votada_id);

-- Cuándo se abrieron los sobres. Desde entonces se ven los premios y ya no se vota.
ALTER TABLE viajes ADD COLUMN premios_abiertos_at timestamptz;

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

-- Down Migration

DELETE FROM avisos WHERE tipo IN ('ruleta_girada', 'premios_abiertos');
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo', 'reserva_mantenida',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado', 'equipaje_asignado',
  'tarea_nueva', 'tarea_marcada', 'tarea_desmarcada', 'tarea_borrada', 'tarea_asignada',
  'votacion_nueva', 'votacion_cerrada', 'votacion_borrada'
));
ALTER TABLE viajes DROP COLUMN premios_abiertos_at;
DROP TABLE votos_premios;
DROP TABLE tiradas;
