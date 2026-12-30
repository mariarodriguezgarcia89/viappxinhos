-- Up Migration

-- Cada navegador en el que alguien ha activado las notificaciones. El endpoint es la dirección que da
-- el navegador (Google, Apple, Mozilla o Microsoft) para llegar a ese dispositivo.
CREATE TABLE suscripciones (
  endpoint   text PRIMARY KEY,
  usuaria_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  p256dh     text NOT NULL,
  auth       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX suscripciones_usuaria_idx ON suscripciones (usuaria_id);

-- Recordatorios ya enviados, para no repetirlos. 'reserva_id' es de un alojamiento o de un transporte;
-- con la fecha dentro, si cambia el plazo se vuelve a avisar.
CREATE TABLE recordatorios (
  viaje_id       uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  reserva_id     uuid NOT NULL,
  cancelar_hasta date NOT NULL,
  dias           integer NOT NULL,
  PRIMARY KEY (reserva_id, cancelar_hasta, dias)
);
CREATE INDEX recordatorios_viaje_idx ON recordatorios (viaje_id);

-- Down Migration

DROP TABLE recordatorios;
DROP TABLE suscripciones;
