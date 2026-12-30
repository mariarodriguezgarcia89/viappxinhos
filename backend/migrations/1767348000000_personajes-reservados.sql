-- Up Migration

-- Personajes ya hechos para quien se registre con un email. Se guarda la huella del email y no el email,
-- porque esa persona todavía no tiene cuenta. La fila se borra al registrarse.
CREATE TABLE personajes_reservados (
  huella     text PRIMARY KEY CHECK (huella ~ '^[0-9a-f]{64}$'),
  avatar     jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Down Migration

DROP TABLE personajes_reservados;
