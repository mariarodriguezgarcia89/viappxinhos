-- Up Migration

-- Cómo va hoy cada cual en un viaje (ojeras, resaca…). Se lo pone una misma persona y cambia su
-- personaje durante un día. Solo uno a la vez.
CREATE TABLE estados (
  viaje_id   uuid NOT NULL,
  usuaria_id uuid NOT NULL,
  estado     text NOT NULL CHECK (estado IN ('ojeras', 'quemado', 'resaca', 'mosqueo', 'amor', 'ducha')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (viaje_id, usuaria_id),
  FOREIGN KEY (viaje_id, usuaria_id) REFERENCES participantes (viaje_id, usuaria_id) ON DELETE CASCADE
);

-- Down Migration

DROP TABLE estados;
