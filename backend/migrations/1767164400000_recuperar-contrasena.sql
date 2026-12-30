-- Up Migration

-- Sube cada vez que cambia la contraseña: las sesiones abiertas antes dejan de valer.
ALTER TABLE usuarias ADD COLUMN version_sesion integer NOT NULL DEFAULT 0;

-- El último enlace para recuperar la contraseña de cada cuenta. Solo se guarda su huella: con la base de
-- datos en la mano no se podría entrar en ninguna cuenta.
CREATE TABLE recuperaciones (
  usuaria_id uuid PRIMARY KEY REFERENCES usuarias (id) ON DELETE CASCADE,
  huella     bytea NOT NULL UNIQUE,
  caduca_at  timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Down Migration

DROP TABLE recuperaciones;
ALTER TABLE usuarias DROP COLUMN version_sesion;
