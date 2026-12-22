-- ============================================================================
-- Barberia El Corte - 0014: integracion WhatsApp (WABridge)
-- Requiere 0001..0013. Idempotente y compatible hacia atras.
--
-- Incluye:
-- 1) whatsapp_admin_phone configurable por organizacion (default para la org demo).
-- 2) origen de cita 'whatsapp'.
-- 3) tabla de idempotencia para operaciones desde WABridge (service_role).
-- 4) RPCs transaccionales para crear, reagendar, cancelar y listar citas.
-- ============================================================================

-- 1) Administrador de WhatsApp por organizacion
alter table barberia.organizaciones
  add column if not exists whatsapp_admin_phone text;

update barberia.organizaciones
   set whatsapp_admin_phone = '573023233326'
 where slug = 'default'
   and whatsapp_admin_phone is null;

-- 2) Origen 'whatsapp' ademas de manual/online
do $$
declare
  r record;
begin
  for r in
    select conname
      from pg_constraint
     where conrelid = 'barberia.citas'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%origen%'
  loop
    execute format('alter table barberia.citas drop constraint %I', r.conname);
  end loop;
  alter table barberia.citas
    add constraint citas_origen_check check (origen in ('manual', 'online', 'whatsapp'));
end
$$;

-- 3) Idempotencia de operaciones WhatsApp (solo backend service_role)
create table if not exists barberia.whatsapp_operaciones (
  idempotency_key text primary key,
  operacion text not null check (operacion in ('crear', 'reagendar', 'cancelar')),
  organizacion_id uuid references barberia.organizaciones(id) on delete cascade,
  cita_id uuid references barberia.citas(id) on delete set null,
  respuesta jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);

alter table barberia.whatsapp_operaciones enable row level security;
revoke all on table barberia.whatsapp_operaciones from anon, authenticated;
grant all on table barberia.whatsapp_operaciones to service_role;

-- 4) RPCs atomicas para el conector de WhatsApp
create or replace function barberia.whatsapp_crear_cita(
  p_slug text,
  p_barbero_id uuid,
  p_servicio_id uuid,
  p_fecha date,
  p_hora text,
  p_nombre text,
  p_telefono text,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = barberia, public
as $$
declare
  v_org barberia.organizaciones%rowtype;
  v_barbero barberia.barberos%rowtype;
  v_servicio barberia.servicios%rowtype;
  v_cliente_id uuid;
  v_cita_id uuid;
  v_prev jsonb;
  v_phone text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_start int;
  v_end int;
  v_hora_fin text;
  v_fecha_actual date;
  v_ahora_min int;
  v_resp jsonb;
begin
  select * into v_org
    from barberia.organizaciones
   where slug = lower(btrim(coalesce(p_slug, ''))) and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'ORG_NO_ENCONTRADA';
  end if;

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    select respuesta into v_prev
      from barberia.whatsapp_operaciones
     where idempotency_key = btrim(p_idempotency_key);
    if v_prev is not null then
      return v_prev;
    end if;
  end if;

  if p_servicio_id is null then
    raise exception using errcode = 'P0001', message = 'SERVICIO_INVALIDO';
  end if;
  select * into v_servicio
    from barberia.servicios
   where id = p_servicio_id and organizacion_id = v_org.id and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'SERVICIO_INVALIDO';
  end if;

  if length(v_phone) < 7 or length(v_phone) > 15 then
    raise exception using errcode = 'P0001', message = 'TELEFONO_INVALIDO';
  end if;
  if length(v_nombre) < 2 or length(v_nombre) > 100 then
    raise exception using errcode = 'P0001', message = 'NOMBRE_INVALIDO';
  end if;

  v_fecha_actual := (now() at time zone 'America/Bogota')::date;
  v_ahora_min := extract(hour from (now() at time zone 'America/Bogota'))::int * 60
               + extract(minute from (now() at time zone 'America/Bogota'))::int;
  if p_fecha is null or p_fecha < v_fecha_actual then
    raise exception using errcode = 'P0001', message = 'FECHA_PASADA';
  end if;
  if p_hora is null or p_hora !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception using errcode = 'P0001', message = 'HORA_INVALIDA';
  end if;
  v_start := split_part(p_hora, ':', 1)::int * 60 + split_part(p_hora, ':', 2)::int;
  v_end := v_start + v_servicio.duracion;
  if v_start < 9 * 60 or v_end > 20 * 60 or (v_start % 30) <> 0 then
    raise exception using errcode = 'P0001', message = 'FUERA_DE_HORARIO';
  end if;
  if p_fecha = v_fecha_actual and v_start <= v_ahora_min then
    raise exception using errcode = 'P0001', message = 'HORA_PASADA';
  end if;
  v_hora_fin := lpad((v_end / 60)::text, 2, '0') || ':' || lpad((v_end % 60)::text, 2, '0');

  -- Serializa reservas de la organizacion para esa fecha (evita cruces concurrentes).
  perform pg_advisory_xact_lock(hashtextextended(v_org.id::text || '|' || p_fecha::text, 0));

  if p_barbero_id is null then
    select b.* into v_barbero
      from barberia.barberos b
     where b.organizacion_id = v_org.id
       and b.activo = true
       and not exists (
         select 1
           from barberia.citas c
          where c.organizacion_id = v_org.id
            and c.barbero_id = b.id
            and c.fecha = p_fecha
            and c.estado not in ('cancelada', 'no_show')
            and v_start < (split_part(c.hora_fin, ':', 1)::int * 60 + split_part(c.hora_fin, ':', 2)::int)
            and v_end > (split_part(c.hora, ':', 1)::int * 60 + split_part(c.hora, ':', 2)::int)
       )
     order by b.nombre
     limit 1;
    if not found then
      raise exception using errcode = 'P0001', message = 'SLOT_OCUPADO';
    end if;
  else
    select * into v_barbero
      from barberia.barberos
     where id = p_barbero_id and organizacion_id = v_org.id and activo = true;
    if not found then
      raise exception using errcode = 'P0001', message = 'BARBERO_INVALIDO';
    end if;
    if exists (
      select 1
        from barberia.citas c
       where c.organizacion_id = v_org.id
         and c.barbero_id = v_barbero.id
         and c.fecha = p_fecha
         and c.estado not in ('cancelada', 'no_show')
         and v_start < (split_part(c.hora_fin, ':', 1)::int * 60 + split_part(c.hora_fin, ':', 2)::int)
         and v_end > (split_part(c.hora, ':', 1)::int * 60 + split_part(c.hora, ':', 2)::int)
    ) then
      raise exception using errcode = 'P0001', message = 'SLOT_OCUPADO';
    end if;
  end if;

  select id into v_cliente_id
    from barberia.clientes
   where organizacion_id = v_org.id
     and regexp_replace(coalesce(telefono, ''), '[^0-9]', '', 'g') = v_phone
   limit 1;
  if v_cliente_id is null then
    insert into barberia.clientes (nombre, telefono, notas, organizacion_id)
    values (v_nombre, v_phone, 'Reserva WhatsApp', v_org.id)
    returning id into v_cliente_id;
  end if;

  insert into barberia.citas (cliente_id, barbero_id, servicio_id, fecha, hora, hora_fin, estado, origen, organizacion_id)
  values (v_cliente_id, v_barbero.id, v_servicio.id, p_fecha, p_hora, v_hora_fin, 'pendiente', 'whatsapp', v_org.id)
  returning id into v_cita_id;

  v_resp := jsonb_build_object(
    'ok', true,
    'cita', jsonb_build_object(
      'id', v_cita_id,
      'fecha', to_char(p_fecha, 'YYYY-MM-DD'),
      'hora', p_hora,
      'hora_fin', v_hora_fin,
      'estado', 'pendiente',
      'origen', 'whatsapp',
      'servicio_id', v_servicio.id,
      'servicio', v_servicio.nombre,
      'precio', v_servicio.precio,
      'duracion', v_servicio.duracion,
      'barbero_id', v_barbero.id,
      'barbero', v_barbero.nombre,
      'cliente_nombre', v_nombre,
      'telefono', v_phone,
      'organizacion', v_org.nombre
    )
  );

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    insert into barberia.whatsapp_operaciones (idempotency_key, operacion, organizacion_id, cita_id, respuesta)
    values (btrim(p_idempotency_key), 'crear', v_org.id, v_cita_id, v_resp)
    on conflict (idempotency_key) do nothing;
  end if;

  return v_resp;
end
$$;

create or replace function barberia.whatsapp_listar_citas(
  p_slug text,
  p_telefono text
) returns jsonb
language plpgsql
security definer
set search_path = barberia, public
as $$
declare
  v_org barberia.organizaciones%rowtype;
  v_phone text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_citas jsonb;
begin
  select * into v_org
    from barberia.organizaciones
   where slug = lower(btrim(coalesce(p_slug, ''))) and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'ORG_NO_ENCONTRADA';
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', c.id,
             'fecha', to_char(c.fecha, 'YYYY-MM-DD'),
             'hora', c.hora,
             'hora_fin', c.hora_fin,
             'estado', c.estado,
             'origen', c.origen,
             'servicio_id', c.servicio_id,
             'servicio', s.nombre,
             'precio', s.precio,
             'duracion', s.duracion,
             'barbero_id', c.barbero_id,
             'barbero', b.nombre,
             'cliente_nombre', cl.nombre,
             'telefono', regexp_replace(coalesce(cl.telefono, ''), '[^0-9]', '', 'g')
           ) order by c.fecha, c.hora
         ), '[]'::jsonb)
    into v_citas
    from barberia.citas c
    join barberia.clientes cl on cl.id = c.cliente_id and cl.organizacion_id = c.organizacion_id
    left join barberia.servicios s on s.id = c.servicio_id
    left join barberia.barberos b on b.id = c.barbero_id
   where c.organizacion_id = v_org.id
     and regexp_replace(coalesce(cl.telefono, ''), '[^0-9]', '', 'g') = v_phone
     and c.estado in ('pendiente', 'confirmada')
     and c.fecha >= v_hoy;

  return jsonb_build_object('ok', true, 'citas', v_citas);
end
$$;

create or replace function barberia.whatsapp_reagendar_cita(
  p_slug text,
  p_telefono text,
  p_cita_id uuid,
  p_barbero_id uuid,
  p_servicio_id uuid,
  p_fecha date,
  p_hora text,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = barberia, public
as $$
declare
  v_org barberia.organizaciones%rowtype;
  v_cita barberia.citas%rowtype;
  v_barbero barberia.barberos%rowtype;
  v_servicio barberia.servicios%rowtype;
  v_prev jsonb;
  v_phone text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_start int;
  v_end int;
  v_hora_fin text;
  v_fecha_actual date;
  v_ahora_min int;
  v_resp jsonb;
begin
  select * into v_org
    from barberia.organizaciones
   where slug = lower(btrim(coalesce(p_slug, ''))) and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'ORG_NO_ENCONTRADA';
  end if;

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    select respuesta into v_prev
      from barberia.whatsapp_operaciones
     where idempotency_key = btrim(p_idempotency_key);
    if v_prev is not null then
      return v_prev;
    end if;
  end if;

  select c.* into v_cita
    from barberia.citas c
    join barberia.clientes cl on cl.id = c.cliente_id and cl.organizacion_id = c.organizacion_id
   where c.id = p_cita_id
     and c.organizacion_id = v_org.id
     and regexp_replace(coalesce(cl.telefono, ''), '[^0-9]', '', 'g') = v_phone;
  if not found then
    raise exception using errcode = 'P0001', message = 'CITA_NO_ENCONTRADA';
  end if;
  if v_cita.estado not in ('pendiente', 'confirmada') then
    raise exception using errcode = 'P0001', message = 'CITA_NO_EDITABLE';
  end if;

  select * into v_servicio
    from barberia.servicios
   where id = coalesce(p_servicio_id, v_cita.servicio_id)
     and organizacion_id = v_org.id and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'SERVICIO_INVALIDO';
  end if;

  select * into v_barbero
    from barberia.barberos
   where id = coalesce(p_barbero_id, v_cita.barbero_id)
     and organizacion_id = v_org.id and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'BARBERO_INVALIDO';
  end if;

  v_fecha_actual := (now() at time zone 'America/Bogota')::date;
  v_ahora_min := extract(hour from (now() at time zone 'America/Bogota'))::int * 60
               + extract(minute from (now() at time zone 'America/Bogota'))::int;
  if p_fecha is null or p_fecha < v_fecha_actual then
    raise exception using errcode = 'P0001', message = 'FECHA_PASADA';
  end if;
  if p_hora is null or p_hora !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception using errcode = 'P0001', message = 'HORA_INVALIDA';
  end if;
  v_start := split_part(p_hora, ':', 1)::int * 60 + split_part(p_hora, ':', 2)::int;
  v_end := v_start + v_servicio.duracion;
  if v_start < 9 * 60 or v_end > 20 * 60 or (v_start % 30) <> 0 then
    raise exception using errcode = 'P0001', message = 'FUERA_DE_HORARIO';
  end if;
  if p_fecha = v_fecha_actual and v_start <= v_ahora_min then
    raise exception using errcode = 'P0001', message = 'HORA_PASADA';
  end if;
  v_hora_fin := lpad((v_end / 60)::text, 2, '0') || ':' || lpad((v_end % 60)::text, 2, '0');

  perform pg_advisory_xact_lock(hashtextextended(v_org.id::text || '|' || p_fecha::text, 0));

  if exists (
    select 1
      from barberia.citas c
     where c.organizacion_id = v_org.id
       and c.barbero_id = v_barbero.id
       and c.fecha = p_fecha
       and c.id <> v_cita.id
       and c.estado not in ('cancelada', 'no_show')
       and v_start < (split_part(c.hora_fin, ':', 1)::int * 60 + split_part(c.hora_fin, ':', 2)::int)
       and v_end > (split_part(c.hora, ':', 1)::int * 60 + split_part(c.hora, ':', 2)::int)
  ) then
    raise exception using errcode = 'P0001', message = 'SLOT_OCUPADO';
  end if;

  update barberia.citas
     set barbero_id = v_barbero.id,
         servicio_id = v_servicio.id,
         fecha = p_fecha,
         hora = p_hora,
         hora_fin = v_hora_fin
   where id = v_cita.id;

  v_resp := jsonb_build_object(
    'ok', true,
    'cita', jsonb_build_object(
      'id', v_cita.id,
      'fecha', to_char(p_fecha, 'YYYY-MM-DD'),
      'hora', p_hora,
      'hora_fin', v_hora_fin,
      'estado', v_cita.estado,
      'origen', v_cita.origen,
      'servicio_id', v_servicio.id,
      'servicio', v_servicio.nombre,
      'precio', v_servicio.precio,
      'duracion', v_servicio.duracion,
      'barbero_id', v_barbero.id,
      'barbero', v_barbero.nombre,
      'cliente_nombre', (select cl.nombre from barberia.clientes cl where cl.id = v_cita.cliente_id),
      'telefono', v_phone,
      'organizacion', v_org.nombre
    ),
    'anterior', jsonb_build_object(
      'fecha', to_char(v_cita.fecha, 'YYYY-MM-DD'),
      'hora', v_cita.hora,
      'barbero_id', v_cita.barbero_id,
      'servicio_id', v_cita.servicio_id
    )
  );

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    insert into barberia.whatsapp_operaciones (idempotency_key, operacion, organizacion_id, cita_id, respuesta)
    values (btrim(p_idempotency_key), 'reagendar', v_org.id, v_cita.id, v_resp)
    on conflict (idempotency_key) do nothing;
  end if;

  return v_resp;
end
$$;

create or replace function barberia.whatsapp_cancelar_cita(
  p_slug text,
  p_telefono text,
  p_cita_id uuid,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = barberia, public
as $$
declare
  v_org barberia.organizaciones%rowtype;
  v_cita barberia.citas%rowtype;
  v_prev jsonb;
  v_phone text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_resp jsonb;
begin
  select * into v_org
    from barberia.organizaciones
   where slug = lower(btrim(coalesce(p_slug, ''))) and activo = true;
  if not found then
    raise exception using errcode = 'P0001', message = 'ORG_NO_ENCONTRADA';
  end if;

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    select respuesta into v_prev
      from barberia.whatsapp_operaciones
     where idempotency_key = btrim(p_idempotency_key);
    if v_prev is not null then
      return v_prev;
    end if;
  end if;

  select c.* into v_cita
    from barberia.citas c
    join barberia.clientes cl on cl.id = c.cliente_id and cl.organizacion_id = c.organizacion_id
   where c.id = p_cita_id
     and c.organizacion_id = v_org.id
     and regexp_replace(coalesce(cl.telefono, ''), '[^0-9]', '', 'g') = v_phone;
  if not found then
    raise exception using errcode = 'P0001', message = 'CITA_NO_ENCONTRADA';
  end if;
  if v_cita.estado not in ('pendiente', 'confirmada') then
    raise exception using errcode = 'P0001', message = 'CITA_NO_EDITABLE';
  end if;

  update barberia.citas set estado = 'cancelada' where id = v_cita.id;

  v_resp := jsonb_build_object(
    'ok', true,
    'cita', jsonb_build_object(
      'id', v_cita.id,
      'fecha', to_char(v_cita.fecha, 'YYYY-MM-DD'),
      'hora', v_cita.hora,
      'hora_fin', v_cita.hora_fin,
      'estado', 'cancelada',
      'origen', v_cita.origen,
      'servicio_id', v_cita.servicio_id,
      'servicio', (select s.nombre from barberia.servicios s where s.id = v_cita.servicio_id),
      'barbero_id', v_cita.barbero_id,
      'barbero', (select b.nombre from barberia.barberos b where b.id = v_cita.barbero_id),
      'cliente_nombre', (select cl.nombre from barberia.clientes cl where cl.id = v_cita.cliente_id),
      'telefono', v_phone,
      'organizacion', v_org.nombre
    )
  );

  if p_idempotency_key is not null and length(btrim(p_idempotency_key)) > 0 then
    insert into barberia.whatsapp_operaciones (idempotency_key, operacion, organizacion_id, cita_id, respuesta)
    values (btrim(p_idempotency_key), 'cancelar', v_org.id, v_cita.id, v_resp)
    on conflict (idempotency_key) do nothing;
  end if;

  return v_resp;
end
$$;

revoke all on function barberia.whatsapp_crear_cita(text, uuid, uuid, date, text, text, text, text) from public, anon, authenticated;
revoke all on function barberia.whatsapp_listar_citas(text, text) from public, anon, authenticated;
revoke all on function barberia.whatsapp_reagendar_cita(text, text, uuid, uuid, uuid, date, text, text) from public, anon, authenticated;
revoke all on function barberia.whatsapp_cancelar_cita(text, text, uuid, text) from public, anon, authenticated;

grant execute on function barberia.whatsapp_crear_cita(text, uuid, uuid, date, text, text, text, text) to service_role;
grant execute on function barberia.whatsapp_listar_citas(text, text) to service_role;
grant execute on function barberia.whatsapp_reagendar_cita(text, text, uuid, uuid, uuid, date, text, text) to service_role;
grant execute on function barberia.whatsapp_cancelar_cita(text, text, uuid, text) to service_role;
