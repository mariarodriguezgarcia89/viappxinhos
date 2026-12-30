-- Up Migration

-- Último día para cancelar gratis una reserva, y si el grupo ya ha decidido quedársela.
ALTER TABLE alojamientos
  ADD COLUMN cancelar_hasta date CHECK (cancelar_hasta <= fecha_entrada),
  ADD COLUMN se_mantiene boolean NOT NULL DEFAULT false;
ALTER TABLE transportes
  ADD COLUMN cancelar_hasta date CHECK (cancelar_hasta <= fecha_salida),
  ADD COLUMN se_mantiene boolean NOT NULL DEFAULT false;

ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo', 'reserva_mantenida',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));

-- Down Migration

DELETE FROM avisos WHERE tipo = 'reserva_mantenida';
ALTER TABLE avisos DROP CONSTRAINT avisos_tipo_check;
ALTER TABLE avisos ADD CONSTRAINT avisos_tipo_check CHECK (tipo IN (
  'union', 'viaje',
  'actividad_nueva', 'actividad_cambiada', 'actividad_borrada',
  'alojamiento_nuevo', 'alojamiento_cambiado', 'alojamiento_borrado',
  'transporte_nuevo', 'transporte_cambiado', 'transporte_borrado', 'billete_nuevo',
  'gasto_nuevo', 'gasto_cambiado', 'gasto_borrado', 'pago_nuevo',
  'equipaje_nuevo', 'equipaje_marcado', 'equipaje_desmarcado', 'equipaje_borrado'
));
ALTER TABLE transportes DROP COLUMN se_mantiene, DROP COLUMN cancelar_hasta;
ALTER TABLE alojamientos DROP COLUMN se_mantiene, DROP COLUMN cancelar_hasta;
