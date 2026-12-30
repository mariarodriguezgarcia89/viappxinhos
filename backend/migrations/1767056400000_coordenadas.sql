-- Up Migration

-- Dónde cae en el mapa cada sitio del viaje, por el texto con el que está escrito. Así cada uno se
-- busca una sola vez para todo el grupo. Sin lat ni lng: se buscó y no se encontró.
CREATE TABLE coordenadas (
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  texto      text NOT NULL CHECK (texto <> ''),
  lat        double precision CHECK (lat BETWEEN -90 AND 90),
  lng        double precision CHECK (lng BETWEEN -180 AND 180),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (viaje_id, texto),
  CHECK ((lat IS NULL) = (lng IS NULL))
);

-- Down Migration

DROP TABLE coordenadas;
