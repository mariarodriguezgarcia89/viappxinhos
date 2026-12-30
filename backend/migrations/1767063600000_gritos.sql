-- Up Migration

-- «Pegar un grito»: una frase que suelta el personaje de quien la manda en la pantalla de los demás.
CREATE TABLE gritos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  autora_id  uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  texto      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gritos_viaje_idx ON gritos (viaje_id);
CREATE INDEX gritos_autora_idx ON gritos (autora_id);

-- A quién le falta por verlo. Cuando lo ha visto todo el mundo, el grito se borra.
CREATE TABLE gritos_pendientes (
  grito_id   uuid NOT NULL REFERENCES gritos (id) ON DELETE CASCADE,
  usuaria_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  PRIMARY KEY (usuaria_id, grito_id)
);
CREATE INDEX gritos_pendientes_grito_idx ON gritos_pendientes (grito_id);

-- Down Migration

DROP TABLE gritos_pendientes;
DROP TABLE gritos;
