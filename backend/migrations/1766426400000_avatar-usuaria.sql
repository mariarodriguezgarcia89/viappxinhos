-- Up Migration

-- Personaje pixel art de cada usuaria: { pelo: 'largo', colorPelo: 'negro', … }.
-- Nulo hasta que se lo crea. Las piezas viven en el frontend (src/avatar/piezas.js).
ALTER TABLE usuarias ADD COLUMN avatar jsonb
  CHECK (avatar IS NULL OR jsonb_typeof(avatar) = 'object');

-- Down Migration

ALTER TABLE usuarias DROP COLUMN avatar;
