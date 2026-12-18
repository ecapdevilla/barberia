-- Prueba de aislamiento multi-tenant/RLS entre dos organizaciones.
-- Uso (drill local con PostgreSQL 17; ver docs/BACKUPS_Y_RECUPERACION.md):
--   psql "$LOCAL_DB_URL" -f supabase/tests/rls_isolation.sql
-- También aplica a un proyecto Supabase de pruebas (ejecutar como postgres/SQL Editor).
-- Todo ocurre en una transacción con ROLLBACK final: no deja datos de prueba.
\set ON_ERROR_STOP on

BEGIN;

-- ---------------------------------------------------------------------------
-- Semilla: 2 organizaciones, 2 usuarios admin, 1 fila en cada una de las 14 tablas
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id, email) VALUES
  ('2fc04c21-b3f3-50b2-b57c-258197a5673d', 'admin-a@rls.test'),
  ('bc7767f5-7f49-5662-b6b2-c58315493069', 'admin-b@rls.test');

INSERT INTO barberia.organizaciones (id, nombre, slug) VALUES
  ('4879ddea-4f5b-5d16-b655-eeaa69c79c79', 'Org RLS A', 'rls-a'),
  ('26b66f0e-e488-5ae0-b13e-923b8416bfaa', 'Org RLS B', 'rls-b');

INSERT INTO barberia.profiles (id, nombre, rol, activo, organizacion_id, master) VALUES
  ('2fc04c21-b3f3-50b2-b57c-258197a5673d', 'Admin A', 'admin', true, '4879ddea-4f5b-5d16-b655-eeaa69c79c79', false),
  ('bc7767f5-7f49-5662-b6b2-c58315493069', 'Admin B', 'admin', true, '26b66f0e-e488-5ae0-b13e-923b8416bfaa', false);

INSERT INTO barberia.membresias (user_id, organizacion_id, rol) VALUES
  ('2fc04c21-b3f3-50b2-b57c-258197a5673d', '4879ddea-4f5b-5d16-b655-eeaa69c79c79', 'admin'),
  ('bc7767f5-7f49-5662-b6b2-c58315493069', '26b66f0e-e488-5ae0-b13e-923b8416bfaa', 'admin');

INSERT INTO barberia.barberos (id, nombre, color, activo, comision_pct, organizacion_id) VALUES
  ('22b9ad04-db6c-5e46-a6a7-e8ac666f84a8', 'Barbero A', '#111111', true, 50, '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('8e97b362-5dcb-54ff-9916-6a0babae9f16', 'Barbero B', '#222222', true, 50, '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.servicios (id, nombre, precio, duracion, activo, organizacion_id) VALUES
  ('8936637f-41ad-539b-821a-4bdb4189d53a', 'Corte A', 20000, 30, true, '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('a7442eef-3ab0-5e5d-9787-b4aed0c1fc30', 'Corte B', 20000, 30, true, '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.productos (id, nombre, precio, stock, activo, organizacion_id) VALUES
  ('c28e0474-6adb-5aa3-8dd8-5a79e901afcc', 'Producto A', 10000, 5, true, '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('49216177-ee89-5eb8-80c9-49e36270ddc2', 'Producto B', 10000, 5, true, '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.clientes (id, nombre, telefono, organizacion_id) VALUES
  ('f936a155-c111-5861-b2cf-e279c4c2e098', 'Cliente A', '3000000001', '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('29cf5e6e-7dc8-5dfb-9eff-f05f481f1a56', 'Cliente B', '3000000002', '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.citas (id, cliente_id, barbero_id, servicio_id, fecha, hora, hora_fin, estado, origen, organizacion_id) VALUES
  ('33212409-5b9e-580b-82bd-6c261ad483a6', 'f936a155-c111-5861-b2cf-e279c4c2e098', '22b9ad04-db6c-5e46-a6a7-e8ac666f84a8', '8936637f-41ad-539b-821a-4bdb4189d53a', '2099-01-10', '10:00', '10:30', 'pendiente', 'manual', '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('ffd7c97e-6072-5cd8-9b54-89d14549a12c', '29cf5e6e-7dc8-5dfb-9eff-f05f481f1a56', '8e97b362-5dcb-54ff-9916-6a0babae9f16', 'a7442eef-3ab0-5e5d-9787-b4aed0c1fc30', '2099-01-10', '10:00', '10:30', 'pendiente', 'manual', '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.pagos (id, cita_id, monto, metodo, fecha, organizacion_id) VALUES
  ('e0ddbe17-f8f9-5b89-888c-b6d408bcfa3a', '33212409-5b9e-580b-82bd-6c261ad483a6', 20000, 'efectivo', now(), '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('afa93f7b-c981-5102-8172-9f8be82022db', 'ffd7c97e-6072-5cd8-9b54-89d14549a12c', 20000, 'efectivo', now(), '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.ventas (id, fecha, total, metodo, cliente_id, barbero_id, cita_id, organizacion_id) VALUES
  ('65b4c241-82dc-5cc3-8e50-ddb7b47e13f7', now(), 10000, 'efectivo', 'f936a155-c111-5861-b2cf-e279c4c2e098', '22b9ad04-db6c-5e46-a6a7-e8ac666f84a8', '33212409-5b9e-580b-82bd-6c261ad483a6', '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('be56a3a5-acd3-5053-8bff-963c2adf11eb', now(), 10000, 'efectivo', '29cf5e6e-7dc8-5dfb-9eff-f05f481f1a56', '8e97b362-5dcb-54ff-9916-6a0babae9f16', 'ffd7c97e-6072-5cd8-9b54-89d14549a12c', '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.venta_items (id, venta_id, producto_id, cantidad, precio_unitario, organizacion_id) VALUES
  ('a6617259-7370-52b0-8265-934c8998959c', '65b4c241-82dc-5cc3-8e50-ddb7b47e13f7', 'c28e0474-6adb-5aa3-8dd8-5a79e901afcc', 1, 10000, '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('faaeed3d-6fa1-5e04-afee-1e622b6aa014', 'be56a3a5-acd3-5053-8bff-963c2adf11eb', '49216177-ee89-5eb8-80c9-49e36270ddc2', 1, 10000, '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.cierres_caja (id, fecha, total_efe, total_digital, total_esperado, diferencia, notas, cerrado_en, organizacion_id) VALUES
  ('39b0f5f2-9cea-5417-8062-0b8f86dd7aad', '2099-12-30', 30000, 0, 30000, 0, '', now(), '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('5230d5c3-9d87-57b1-88a8-3166b944d225', '2099-12-31', 30000, 0, 30000, 0, '', now(), '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.gastos (id, fecha, concepto, categoria, monto, cantidad, notas, organizacion_id) VALUES
  ('ffb381ea-0df8-5949-baa9-cc7706b4581e', '2099-01-10', 'Gasto A', 'otro', 1000, 0, '', '4879ddea-4f5b-5d16-b655-eeaa69c79c79'),
  ('5e444234-9076-5665-97a0-32d4bb7a9f38', '2099-01-10', 'Gasto B', 'otro', 1000, 0, '', '26b66f0e-e488-5ae0-b13e-923b8416bfaa');

INSERT INTO barberia.invitaciones (id, codigo, creado_por, usado, organizacion_id, expira_en) VALUES
  ('e91020c5-3f75-5b5b-abdb-863226d2735b', 'RLS-A-TEST', '2fc04c21-b3f3-50b2-b57c-258197a5673d', false, '4879ddea-4f5b-5d16-b655-eeaa69c79c79', now() + interval '30 days'),
  ('cccd6eae-a792-5471-81e2-034f113f0f28', 'RLS-B-TEST', 'bc7767f5-7f49-5662-b6b2-c58315493069', false, '26b66f0e-e488-5ae0-b13e-923b8416bfaa', now() + interval '30 days');

-- ---------------------------------------------------------------------------
-- Pruebas como rol authenticated con JWT de usuario A (admin de Org A)
-- ---------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '2fc04c21-b3f3-50b2-b57c-258197a5673d', true);

DO $$
DECLARE
  tablas text[] := ARRAY[
    'organizaciones','profiles','membresias','barberos','servicios','productos','clientes',
    'citas','pagos','ventas','venta_items','cierres_caja','gastos','invitaciones'
  ];
  con_org text[] := ARRAY[
    'profiles','membresias','barberos','servicios','productos','clientes',
    'citas','pagos','ventas','venta_items','cierres_caja','gastos','invitaciones'
  ];
  t text;
  n int;
  v_org uuid := '4879ddea-4f5b-5d16-b655-eeaa69c79c79';
  v_other uuid := '26b66f0e-e488-5ae0-b13e-923b8416bfaa';
BEGIN
  FOREACH t IN ARRAY tablas LOOP
    EXECUTE format('SELECT count(*) FROM barberia.%I', t) INTO n;
    IF n <> 1 THEN
      RAISE EXCEPTION 'RLS usuario A: % devolvió % filas (esperado 1)', t, n;
    END IF;
  END LOOP;

  FOREACH t IN ARRAY con_org LOOP
    EXECUTE format('SELECT count(*) FROM barberia.%I WHERE organizacion_id = $1', t) INTO n USING v_other;
    IF n <> 0 THEN
      RAISE EXCEPTION 'RLS usuario A: % expone % filas de otra organización', t, n;
    END IF;
  END LOOP;

  UPDATE barberia.barberos SET nombre = 'Hackeado' WHERE organizacion_id = v_other;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'RLS usuario A: UPDATE cruzado afectó % filas', n; END IF;

  DELETE FROM barberia.clientes WHERE organizacion_id = v_other;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'RLS usuario A: DELETE cruzado afectó % filas', n; END IF;

  UPDATE barberia.barberos SET nombre = 'Barbero A editado' WHERE organizacion_id = v_org;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'RLS usuario A: UPDATE propio afectó % filas (esperado 1)', n; END IF;

  BEGIN
    INSERT INTO barberia.clientes (id, nombre, telefono, organizacion_id)
    VALUES ('6a7e45d6-08bd-52a2-bee1-8ae76aa654b9', 'Cruzado', '3999999999', v_other);
    RAISE EXCEPTION 'RLS usuario A: INSERT en otra organización fue permitido';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- esperado: violación de política RLS (42501)
  END;

  RAISE NOTICE 'RLS OK usuario A: 14 tablas aisladas, sin update/delete/insert cruzado';
END $$;

-- ---------------------------------------------------------------------------
-- Pruebas como usuario B (admin de Org B)
-- ---------------------------------------------------------------------------
SELECT set_config('request.jwt.claim.sub', 'bc7767f5-7f49-5662-b6b2-c58315493069', true);

DO $$
DECLARE
  tablas text[] := ARRAY[
    'organizaciones','profiles','membresias','barberos','servicios','productos','clientes',
    'citas','pagos','ventas','venta_items','cierres_caja','gastos','invitaciones'
  ];
  con_org text[] := ARRAY[
    'profiles','membresias','barberos','servicios','productos','clientes',
    'citas','pagos','ventas','venta_items','cierres_caja','gastos','invitaciones'
  ];
  t text;
  n int;
  v_org uuid := '26b66f0e-e488-5ae0-b13e-923b8416bfaa';
  v_other uuid := '4879ddea-4f5b-5d16-b655-eeaa69c79c79';
BEGIN
  FOREACH t IN ARRAY tablas LOOP
    EXECUTE format('SELECT count(*) FROM barberia.%I', t) INTO n;
    IF n <> 1 THEN
      RAISE EXCEPTION 'RLS usuario B: % devolvió % filas (esperado 1)', t, n;
    END IF;
  END LOOP;

  FOREACH t IN ARRAY con_org LOOP
    EXECUTE format('SELECT count(*) FROM barberia.%I WHERE organizacion_id = $1', t) INTO n USING v_other;
    IF n <> 0 THEN
      RAISE EXCEPTION 'RLS usuario B: % expone % filas de otra organización', t, n;
    END IF;
  END LOOP;

  UPDATE barberia.barberos SET nombre = 'Hackeado' WHERE organizacion_id = v_other;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'RLS usuario B: UPDATE cruzado afectó % filas', n; END IF;

  BEGIN
    INSERT INTO barberia.clientes (id, nombre, telefono, organizacion_id)
    VALUES ('d160e20f-19cb-57ae-a5f5-ea5e5dd9532f', 'Cruzado', '3999999998', v_other);
    RAISE EXCEPTION 'RLS usuario B: INSERT en otra organización fue permitido';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  RAISE NOTICE 'RLS OK usuario B: 14 tablas aisladas, sin update/insert cruzado';
END $$;

ROLLBACK;
\echo 'rls_isolation: OK'
