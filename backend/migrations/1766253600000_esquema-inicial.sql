-- Up Migration

-- Tipos de actividad del itinerario (RF6)
CREATE TYPE tipo_actividad AS ENUM (
  'tour', 'restaurante', 'monumento', 'museo', 'sitio_interes', 'otro'
);

CREATE TYPE rol_participante AS ENUM ('creadora', 'participante');

-- Actualiza updated_at en cada UPDATE
CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- RF1: cuentas
CREATE TABLE usuarias (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL CHECK (email = lower(email) AND length(trim(email)) > 0),
  password_hash text NOT NULL,
  nombre        text NOT NULL CHECK (length(trim(nombre)) > 0),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX usuarias_email_unico ON usuarias (lower(email));

-- RF2, RF3: viajes con código de invitación
CREATE TABLE viajes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre            text NOT NULL CHECK (length(trim(nombre)) > 0),
  destino           text NOT NULL CHECK (length(trim(destino)) > 0),
  fecha_inicio      date NOT NULL,
  fecha_fin         date NOT NULL,
  codigo_invitacion text NOT NULL UNIQUE,
  creada_por        uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_fin >= fecha_inicio)
);

-- RF4: control de acceso a cada viaje
CREATE TABLE participantes (
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  usuaria_id uuid NOT NULL REFERENCES usuarias (id) ON DELETE CASCADE,
  rol        rol_participante NOT NULL DEFAULT 'participante',
  unida_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (viaje_id, usuaria_id)
);
CREATE INDEX participantes_usuaria_idx ON participantes (usuaria_id);

-- RF5, RF6: itinerario por días
CREATE TABLE actividades (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  fecha      date NOT NULL,
  hora       time,
  titulo     text NOT NULL CHECK (length(trim(titulo)) > 0),
  lugar      text,
  nota       text,
  tipo       tipo_actividad NOT NULL DEFAULT 'otro',
  enlace     text,
  creada_por uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX actividades_viaje_fecha_idx ON actividades (viaje_id, fecha, hora);

-- RF7: alojamientos (varios por viaje)
CREATE TABLE alojamientos (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id       uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  nombre         text NOT NULL CHECK (length(trim(nombre)) > 0),
  direccion      text NOT NULL CHECK (length(trim(direccion)) > 0),
  enlace_reserva text,
  fecha_entrada  date NOT NULL,
  fecha_salida   date NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_salida > fecha_entrada)
);
CREATE INDEX alojamientos_viaje_idx ON alojamientos (viaje_id);

-- RF8: lista de equipaje compartida
CREATE TABLE equipaje_items (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  texto      text NOT NULL CHECK (length(trim(texto)) > 0),
  hecho      boolean NOT NULL DEFAULT false,
  creada_por uuid REFERENCES usuarias (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX equipaje_items_viaje_idx ON equipaje_items (viaje_id);

CREATE TRIGGER usuarias_updated_at BEFORE UPDATE ON usuarias
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER viajes_updated_at BEFORE UPDATE ON viajes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER actividades_updated_at BEFORE UPDATE ON actividades
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER alojamientos_updated_at BEFORE UPDATE ON alojamientos
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER equipaje_items_updated_at BEFORE UPDATE ON equipaje_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Down Migration

DROP TABLE equipaje_items;
DROP TABLE alojamientos;
DROP TABLE actividades;
DROP TABLE participantes;
DROP TABLE viajes;
DROP TABLE usuarias;
DROP FUNCTION set_updated_at();
DROP TYPE rol_participante;
DROP TYPE tipo_actividad;
