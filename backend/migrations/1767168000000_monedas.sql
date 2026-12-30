-- Up Migration

-- Lo que se pagó, si fue en otra moneda: 'importe' va en centésimas de esa moneda (también en las que
-- no tienen decimales) y puede no caber en un integer. 'centimos' sigue siendo lo que cuenta, en euros.
ALTER TABLE gastos
  ADD COLUMN moneda text CHECK (moneda ~ '^[A-Z]{3}$' AND moneda <> 'EUR'),
  ADD COLUMN importe double precision CHECK (importe > 0 AND importe = trunc(importe)),
  ADD CONSTRAINT gastos_moneda_con_importe CHECK ((moneda IS NULL) = (importe IS NULL)),
  ADD CONSTRAINT gastos_pago_en_euros CHECK (NOT es_pago OR moneda IS NULL);

-- Down Migration

ALTER TABLE gastos DROP COLUMN moneda, DROP COLUMN importe;
