-- Up Migration

-- Lo que el grupo necesita saber de una reserva sin entrar en la cuenta de quien la hizo.
-- Todo es opcional. El número y el PIN están para quien haga la entrada; los datos de pago no se guardan.
ALTER TABLE alojamientos
  ADD COLUMN sitio          text CHECK (sitio IN ('booking', 'airbnb')),
  ADD COLUMN reservado_por  uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  ADD COLUMN numero_reserva text,
  ADD COLUMN pin            text,
  ADD COLUMN hora_entrada   time,
  ADD COLUMN hora_salida    time,
  ADD COLUMN habitacion     text,
  ADD COLUMN huespedes      text,
  ADD COLUMN desayuno       boolean,
  ADD COLUMN cancelacion    text,
  ADD COLUMN precio         text,
  ADD COLUMN telefono       text,
  ADD COLUMN nota           text;
CREATE INDEX alojamientos_reservado_por_idx ON alojamientos (reservado_por);

-- Down Migration

ALTER TABLE alojamientos
  DROP COLUMN sitio,
  DROP COLUMN reservado_por,
  DROP COLUMN numero_reserva,
  DROP COLUMN pin,
  DROP COLUMN hora_entrada,
  DROP COLUMN hora_salida,
  DROP COLUMN habitacion,
  DROP COLUMN huespedes,
  DROP COLUMN desayuno,
  DROP COLUMN cancelacion,
  DROP COLUMN precio,
  DROP COLUMN telefono,
  DROP COLUMN nota;
