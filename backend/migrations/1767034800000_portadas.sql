-- Up Migration

-- Foto que cada persona pone en la cabecera de su inicio. Solo la ve ella. El id cambia con cada
-- foto, para que la app sepa que tiene que volver a pedirla.
CREATE TABLE portadas (
  usuaria_id uuid PRIMARY KEY REFERENCES usuarias (id) ON DELETE CASCADE,
  id         uuid NOT NULL DEFAULT gen_random_uuid(),
  datos      bytea NOT NULL
);

-- Down Migration

DROP TABLE portadas;
