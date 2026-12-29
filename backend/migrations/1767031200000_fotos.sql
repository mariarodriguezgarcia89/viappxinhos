-- Up Migration

-- Foto de un viaje, un plan o un alojamiento. Dos formas:
--   { url, pagina, autor, licencia }  foto libre de Wikimedia Commons, con su autoría
--   { id }                            foto propia, guardada en la tabla fotos
ALTER TABLE viajes ADD COLUMN foto jsonb;
ALTER TABLE actividades ADD COLUMN foto jsonb;
ALTER TABLE alojamientos ADD COLUMN foto jsonb;

-- Fotos propias, ya reducidas por la app (JPEG de unos 100 KB). Solo las ve el grupo del viaje.
CREATE TABLE fotos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  datos      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fotos_viaje_idx ON fotos (viaje_id);

-- Down Migration

DROP TABLE fotos;
ALTER TABLE alojamientos DROP COLUMN foto;
ALTER TABLE actividades DROP COLUMN foto;
ALTER TABLE viajes DROP COLUMN foto;
