-- Up Migration

-- Quién lleva cada cosa del equipaje. Si borra su cuenta, queda sin asignar.
ALTER TABLE equipaje_items ADD COLUMN responsable uuid REFERENCES usuarias (id) ON DELETE SET NULL;

-- Tareas del grupo antes o durante el viaje: funcionan igual que el equipaje.
CREATE TABLE tareas (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id    uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  texto       text NOT NULL CHECK (length(trim(texto)) > 0),
  hecho       boolean NOT NULL DEFAULT false,
  responsable uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  creada_por  uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tareas_viaje_idx ON tareas (viaje_id);
CREATE TRIGGER tareas_updated_at BEFORE UPDATE ON tareas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE votaciones (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  pregunta   text NOT NULL CHECK (pregunta <> ''),
  varias     boolean NOT NULL DEFAULT false, -- si se puede elegir más de una opción
  cerrada    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX votaciones_viaje_idx ON votaciones (viaje_id);
CREATE TRIGGER votaciones_updated_at BEFORE UPDATE ON votaciones
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE opciones (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  votacion_id uuid NOT NULL REFERENCES votaciones (id) ON DELETE CASCADE,
  texto       text NOT NULL CHECK (texto <> ''),
  orden       integer NOT NULL,
  UNIQUE (votacion_id, orden)
);

CREATE TABLE votos (
  opcion_id  uuid NOT NULL REFERENCES opciones (id) ON DELETE CASCADE,
  usuaria_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (opcion_id, usuaria_id)
);
CREATE INDEX votos_usuaria_idx ON votos (usuaria_id);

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

-- Down Migration

DELETE FROM avisos WHERE tipo = 'equipaje_asignado' OR tipo LIKE 'tarea\_%' OR tipo LIKE 'votacion\_%';
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo', 'reserva_mantenida',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));
DROP TABLE votos;
DROP TABLE opciones;
DROP TABLE votaciones;
DROP TABLE tareas;
ALTER TABLE equipaje_items DROP COLUMN responsable;
