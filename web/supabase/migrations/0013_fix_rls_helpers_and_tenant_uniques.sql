-- ============================================================================
-- Barbería El Corte — 0013: fix de ejecución de helpers RLS y unicidad por organización
-- Requiere 0001..0012. Idempotente.
--
-- Hallazgos del drill local de restore/RLS (2026-12-17):
-- 1) 0009 revocó EXECUTE de los helpers usados dentro de las políticas RLS para
--    `authenticated`; en una base restaurada desde migraciones, las consultas
--    autenticadas fallan con "permission denied for function current_org_id".
--    Se re-otorga EXECUTE solo a authenticated/service_role (anon sigue sin acceso).
--    Los helpers son SECURITY DEFINER de solo lectura y filtran por auth.uid().
-- 2) `clientes.telefono` y `cierres_caja.fecha` tenían UNIQUE global de 0001,
--    lo que impide que dos organizaciones tengan el mismo teléfono de cliente
--    o cierres de caja en la misma fecha. Se reemplazan por UNIQUE compuesto
--    con organizacion_id.
-- ============================================================================

-- 1) EXECUTE de helpers RLS para usuarios autenticados (necesario para evaluar policies)
grant execute on function barberia.current_org_id() to authenticated, service_role;
grant execute on function barberia.current_rol() to authenticated, service_role;
grant execute on function barberia.current_barbero_id() to authenticated, service_role;
grant execute on function barberia.is_admin() to authenticated, service_role;
grant execute on function barberia.is_staff() to authenticated, service_role;
grant execute on function barberia.is_master() to authenticated, service_role;
grant execute on function barberia.owns_cita(uuid) to authenticated, service_role;
grant execute on function barberia.puede_vender(uuid) to authenticated, service_role;

revoke execute on function barberia.current_org_id() from anon;
revoke execute on function barberia.current_rol() from anon;
revoke execute on function barberia.current_barbero_id() from anon;
revoke execute on function barberia.is_admin() from anon;
revoke execute on function barberia.is_staff() from anon;
revoke execute on function barberia.is_master() from anon;
revoke execute on function barberia.owns_cita(uuid) from anon;
revoke execute on function barberia.puede_vender(uuid) from anon;

-- 2) Unicidad por organización en clientes.telefono
alter table barberia.clientes drop constraint if exists clientes_telefono_key;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'clientes_org_telefono_key'
      and conrelid = 'barberia.clientes'::regclass
  ) then
    alter table barberia.clientes
      add constraint clientes_org_telefono_key unique (organizacion_id, telefono);
  end if;
end
$$;

-- 3) Unicidad por organización en cierres_caja.fecha
alter table barberia.cierres_caja drop constraint if exists cierres_caja_fecha_key;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'cierres_caja_org_fecha_key'
      and conrelid = 'barberia.cierres_caja'::regclass
  ) then
    alter table barberia.cierres_caja
      add constraint cierres_caja_org_fecha_key unique (organizacion_id, fecha);
  end if;
end
$$;
