-- Up Migration

-- RGPD: guardar cuándo aceptó cada usuaria la política de privacidad
-- (prueba del consentimiento). Nulo solo en cuentas anteriores a este cambio.
ALTER TABLE usuarias ADD COLUMN privacidad_aceptada_at timestamptz;

-- Down Migration

ALTER TABLE usuarias DROP COLUMN privacidad_aceptada_at;
