-- ============================================================================
-- Barbería El Corte - 0012: Hardening de perfiles (master) e invitaciones
-- Requiere 0001..0011.
-- - Solo el master puede crear/editar/eliminar filas de barberia.profiles.
-- - Trigger defensivo para impedir que un no-master se asigne master=true.
-- - usar_invitacion: bloquea la fila de la invitación (evita doble uso) y
--   valida el slug.
-- ============================================================================

-- 1) Policies de profiles: escritura solo master
drop policy if exists profiles_insert on barberia.profiles;
create policy profiles_insert on barberia.profiles
  for insert to authenticated
  with check (barberia.is_master());

drop policy if exists profiles_update on barberia.profiles;
create policy profiles_update on barberia.profiles
  for update to authenticated
  using (barberia.is_master())
  with check (barberia.is_master());

drop policy if exists profiles_delete on barberia.profiles;
create policy profiles_delete on barberia.profiles
  for delete to authenticated
  using (barberia.is_master());

-- La lectura se mantiene: cada usuario ve su perfil y los admin los de su org
drop policy if exists profiles_select on barberia.profiles;
create policy profiles_select on barberia.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or (barberia.is_admin() and organizacion_id = barberia.current_org_id())
  );

-- 2) Trigger defensivo: nadie que no sea master puede asignar master=true
create or replace function barberia.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = barberia, pg_temp
as $$
begin
  if auth.uid() is not null and not barberia.is_master() then
    if tg_op = 'INSERT' and coalesce(new.master, false) then
      raise exception 'Solo el master puede asignar el rol master';
    elsif tg_op = 'UPDATE' and new.master is distinct from old.master then
      raise exception 'Solo el master puede cambiar el rol master';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function barberia.guard_profile_privileges() from public, anon, authenticated;

drop trigger if exists trg_profiles_guard on barberia.profiles;
create trigger trg_profiles_guard
  before insert or update on barberia.profiles
  for each row execute function barberia.guard_profile_privileges();

-- 3) usar_invitacion: bloqueo de fila y validación de slug/nombre
create or replace function barberia.usar_invitacion(
  p_codigo text,
  p_nombre_org text,
  p_slug text
)
returns uuid
language plpgsql
security definer
set search_path = barberia, pg_temp
as $$
declare
  v_inv_id uuid;
  v_org_id uuid;
  v_slug text;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  -- Validar y bloquear código (evita doble uso concurrente)
  select id into v_inv_id
  from barberia.invitaciones
  where codigo = upper(trim(p_codigo))
    and usado = false
    and (expira_en is null or expira_en > now())
  for update;

  if v_inv_id is null then
    raise exception 'Código de invitación inválido o expirado';
  end if;

  if p_nombre_org is null or length(trim(p_nombre_org)) = 0 or length(trim(p_nombre_org)) > 100 then
    raise exception 'Nombre de la barbería requerido (máx. 100 caracteres)';
  end if;

  v_slug := lower(trim(coalesce(p_slug, '')));
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 60 then
    raise exception 'Slug inválido (usa minúsculas, números y guiones)';
  end if;

  -- Crear organización
  insert into barberia.organizaciones (nombre, slug)
  values (trim(p_nombre_org), v_slug)
  returning id into v_org_id;

  -- Crear/actualizar perfil (admin de la nueva org)
  insert into barberia.profiles (id, nombre, rol, organizacion_id, master)
  values (auth.uid(), coalesce((select raw_user_meta_data->>'nombre' from auth.users where id = auth.uid()), split_part((select email from auth.users where id = auth.uid()), '@', 1)), 'admin', v_org_id, false)
  on conflict (id) do update set organizacion_id = v_org_id, rol = 'admin', activo = true;

  -- Membresía
  insert into barberia.membresias (user_id, organizacion_id, rol)
  values (auth.uid(), v_org_id, 'admin')
  on conflict (user_id, organizacion_id) do nothing;

  -- Marcar invitación como usada
  update barberia.invitaciones
  set usado = true,
      usado_por = auth.uid(),
      organizacion_id = v_org_id
  where id = v_inv_id;

  -- Seed inicial
  insert into barberia.barberos (nombre, color, telefono, activo, comision_pct, organizacion_id) values
    ('Carlos Ruiz', '#8b5cf6', '300 111 2233', true, 50, v_org_id),
    ('Andrés Peña', '#06b6d4', '301 444 5566', true, 50, v_org_id),
    ('Diego Mora', '#ec4899', '302 777 8899', true, 50, v_org_id);

  insert into barberia.servicios (nombre, precio, duracion, activo, organizacion_id) values
    ('Corte clásico', 25000, 30, true, v_org_id),
    ('Corte + barba', 35000, 50, true, v_org_id),
    ('Perfilado de barba', 15000, 20, true, v_org_id),
    ('Diseño de cejas', 10000, 15, true, v_org_id),
    ('Corte niños', 20000, 25, true, v_org_id);

  insert into barberia.productos (nombre, precio, stock, activo, categoria, organizacion_id) values
    ('Pomada mate', 22000, 14, true, 'Peinado', v_org_id),
    ('Cera de barba', 18000, 8, true, 'Barba', v_org_id),
    ('Shampoo de menta', 16000, 20, true, 'Lavado', v_org_id),
    ('Aceite de barba', 28000, 5, true, 'Barba', v_org_id),
    ('Gel fijador', 12000, 3, true, 'Peinado', v_org_id);

  return v_org_id;
end;
$$;

revoke all on function barberia.usar_invitacion(text, text, text) from public, anon;
grant execute on function barberia.usar_invitacion(text, text, text) to authenticated, service_role;
