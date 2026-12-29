-- Up Migration

-- Cómo se va y se vuelve: vuelos, trenes, autobuses... Las horas son las de cada sitio.
CREATE TABLE transportes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id      uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  tipo          text NOT NULL CHECK (tipo IN ('avion', 'tren', 'autobus', 'barco', 'coche', 'otro')),
  origen        text NOT NULL CHECK (origen <> ''),
  destino       text NOT NULL CHECK (destino <> ''),
  fecha_salida  date NOT NULL,
  hora_salida   time,
  fecha_llegada date,
  hora_llegada  time,
  punto_salida  text,
  compania      text,
  numero        text,
  localizador   text,
  precio        text,
  enlace        text,
  nota          text,
  reservado_por uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  viajeros      uuid[] NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_llegada >= fecha_salida)
);
CREATE INDEX transportes_viaje_idx ON transportes (viaje_id, fecha_salida, hora_salida);
CREATE INDEX transportes_reservado_por_idx ON transportes (reservado_por);

-- Los billetes, en PDF o en foto. 'de' es la persona que viaja con él; vacío si es de todo el grupo.
-- Llevan datos personales: si esa persona borra su cuenta, se van con ella.
CREATE TABLE billetes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transporte_id uuid NOT NULL REFERENCES transportes (id) ON DELETE CASCADE,
  de            uuid REFERENCES usuarias (id) ON DELETE CASCADE,
  tipo          text NOT NULL CHECK (tipo IN ('application/pdf', 'image/jpeg')),
  datos         bytea NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX billetes_transporte_idx ON billetes (transporte_id);
CREATE INDEX billetes_de_idx ON billetes (de);

ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));

-- Down Migration

DELETE FROM avisos WHERE tipo IN ('transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo');
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));
DROP TABLE billetes;
DROP TABLE transportes;
