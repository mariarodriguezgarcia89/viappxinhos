-- Up Migration

-- Gastos del grupo, en céntimos de euro para que las cuentas salgan exactas.
-- Un pago entre dos personas (es_pago) es lo mismo: lo paga quien debía y es solo para quien cobra.
-- 'pagado_por' y 'entre' no llevan clave ajena a propósito: si alguien borra su cuenta, queda un id
-- que ya no lleva a nadie, y así las cuentas del resto no cambian.
CREATE TABLE gastos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viaje_id   uuid NOT NULL REFERENCES viajes (id) ON DELETE CASCADE,
  concepto   text NOT NULL CHECK (concepto <> ''),
  centimos   integer NOT NULL CHECK (centimos > 0),
  categoria  text NOT NULL CHECK (categoria IN ('comida', 'alojamiento', 'transporte', 'actividad', 'compra', 'otro')),
  fecha      date NOT NULL,
  pagado_por uuid NOT NULL,
  entre      uuid[] NOT NULL CHECK (cardinality(entre) > 0),
  es_pago    boolean NOT NULL DEFAULT false,
  reserva_id uuid, -- alojamiento o transporte del que sale, para no apuntarlo dos veces
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (viaje_id, reserva_id),
  CHECK (NOT es_pago OR (cardinality(entre) = 1 AND entre[1] <> pagado_por))
);
CREATE INDEX gastos_viaje_idx ON gastos (viaje_id, fecha);
CREATE TRIGGER gastos_updated_at BEFORE UPDATE ON gastos
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));

-- Down Migration

DELETE FROM avisos WHERE tipo IN ('gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo');
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));
DROP TABLE gastos;
