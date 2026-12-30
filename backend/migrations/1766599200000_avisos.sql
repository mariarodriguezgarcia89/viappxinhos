-- Up Migration

-- Notificaciones pendientes: lo que ha hecho otra persona en un viaje y usuaria_id aún no ha visto.
-- Al verlas se borran, así que aquí solo hay pendientes. Una fila por persona, viaje y tipo de
-- cambio: si alguien añade 15 cosas seguidas, es un aviso con 15 elementos.
CREATE TABLE avisos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuaria_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  autora_id  uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  tipo       text NOT NULL CHECK (tipo IN (
    'union', 'viaje',
    'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
    'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
    'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
  )),
  detalle    text,
  elementos  uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuaria_id, viaje_id, autora_id, tipo),
  CHECK (usuaria_id <> autora_id)
);
CREATE INDEX avisos_viaje_idx ON avisos (viaje_id);
CREATE INDEX avisos_autora_idx ON avisos (autora_id);

-- Down Migration

DROP TABLE avisos;
