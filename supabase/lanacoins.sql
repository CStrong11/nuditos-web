-- =====================================================================
-- NUDITOS · LanaCoins (referidos + misiones + canje por días)
-- Ejecutar UNA VEZ en el SQL Editor de Supabase.
-- =====================================================================
-- Economía (ajustable):
--   · Referido que se registra -> +50 al referidor; bienvenida +30 al referido.
--   · Referido que se vuelve de pago -> +150 al referidor.
--   · Misiones (una vez c/u) -> +10 a +30.
--   · Compra de patrón (de pago) -> +25 LanaCoins + 30 días de acceso.
--   · Pago/renovación de suscripción -> +100 LanaCoins.
--   · Canje: 7 días=150, 15 días=300, 30 días=500.
-- El saldo = suma del ledger (lanacoins_movimientos). Las escrituras pasan
-- solo por funciones SECURITY DEFINER (nadie se otorga monedas a sí mismo).
-- =====================================================================

-- ---------- Ledger de LanaCoins ----------
create table if not exists public.lanacoins_movimientos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  cantidad    integer not null,          -- + gana, - canjea
  motivo      text not null,             -- 'referido' | 'mision' | 'compra_patron' | 'suscripcion' | 'canje_dias' | 'bono_bienvenida' | 'referido_activo'
  referencia  text,                      -- id de compra / clave de misión / id de referido…
  creado_en   timestamptz not null default now()
);
create index if not exists lanacoins_mov_user_idx on public.lanacoins_movimientos (user_id, creado_en desc);
-- Idempotencia: un mismo (usuario, motivo, referencia) no se otorga dos veces.
create unique index if not exists lanacoins_mov_unico
  on public.lanacoins_movimientos (user_id, motivo, referencia) where referencia is not null;

-- ---------- Guard genérico para recompensas de "una sola vez" (días, bonos) ----------
create table if not exists public.recompensas_otorgadas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  clave      text not null unique,       -- p.ej. 'dias_compra:<compra_id>'
  creado_en  timestamptz not null default now()
);

-- ---------- Catálogo de misiones ----------
create table if not exists public.misiones (
  clave       text primary key,
  titulo      text not null,
  descripcion text,
  recompensa  integer not null,
  orden       integer not null default 0,
  activa      boolean not null default true
);

insert into public.misiones (clave, titulo, descripcion, recompensa, orden) values
  ('perfil',          'Completa tu perfil',        'Ponle tu nombre a tu cuenta.',                    15, 1),
  ('valor_hora',      'Define tu valor por hora',  'Para calcular la mano de obra de tus proyectos.', 15, 2),
  ('primer_hilo',     'Registra tu primer hilo',   'Agrega un hilo a tu inventario.',                 15, 3),
  ('primer_insumo',   'Registra tu primer insumo', 'Agrega un insumo (ojitos, relleno…).',            10, 4),
  ('primer_proyecto', 'Crea tu primer proyecto',   'Empieza a llevar el costo de un tejido.',         20, 5),
  ('primera_compra',  'Compra tu primer patrón',   'Estrénate en la tienda de patrones.',             30, 6),
  ('tutorial',        'Haz el tour de bienvenida', 'Conoce la app en 1 minuto.',                      10, 7)
on conflict (clave) do nothing;

-- ---------- Referidos ----------
alter table public.perfiles
  add column if not exists codigo_referido text;
create unique index if not exists perfiles_codigo_referido_unico
  on public.perfiles (codigo_referido) where codigo_referido is not null;

create table if not exists public.referidos (
  id           uuid primary key default gen_random_uuid(),
  referidor_id uuid not null references auth.users(id) on delete cascade,
  referido_id  uuid not null unique references auth.users(id) on delete cascade,
  -- 'registrado' | 'activo' (ya pagó)
  estado       text not null default 'registrado',
  creado_en    timestamptz not null default now()
);
create index if not exists referidos_referidor_idx on public.referidos (referidor_id);

-- ---------- RLS ----------
alter table public.lanacoins_movimientos enable row level security;
alter table public.misiones              enable row level security;
alter table public.referidos             enable row level security;
alter table public.recompensas_otorgadas enable row level security;

drop policy if exists "lanacoins propios" on public.lanacoins_movimientos;
create policy "lanacoins propios" on public.lanacoins_movimientos
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "misiones lectura" on public.misiones;
create policy "misiones lectura" on public.misiones
  for select to anon, authenticated using (activa);

drop policy if exists "referidos propios" on public.referidos;
create policy "referidos propios" on public.referidos
  for select to authenticated using (referidor_id = auth.uid() or referido_id = auth.uid());
-- recompensas_otorgadas: sin políticas de lectura; solo uso interno/servidor.

-- =====================================================================
-- FUNCIONES
-- =====================================================================

-- Saldo actual de LanaCoins.
create or replace function public.lanacoins_saldo(p_user uuid default auth.uid())
returns integer
language sql stable security definer set search_path = public
as $$
  select coalesce((select sum(cantidad) from public.lanacoins_movimientos where user_id = p_user), 0)::integer;
$$;
grant execute on function public.lanacoins_saldo(uuid) to authenticated;

-- Otorga LanaCoins (interno / servidor). Idempotente por (user, motivo, ref).
-- Devuelve true si se otorgó (false si ya existía ese movimiento).
create or replace function public.otorgar_lanacoins(
  p_user uuid, p_cantidad integer, p_motivo text, p_referencia text default null
)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.lanacoins_movimientos (user_id, cantidad, motivo, referencia)
  values (p_user, p_cantidad, p_motivo, p_referencia)
  on conflict do nothing;
  return found;
end;
$$;
grant execute on function public.otorgar_lanacoins(uuid, integer, text, text) to service_role;

-- Extiende el acceso de un usuario N días (no toca vitalicias). Interno.
create or replace function public._extender_acceso(p_user uuid, p_dias integer)
returns timestamptz
language plpgsql security definer set search_path = public
as $$
declare v_fecha timestamptz;
begin
  update public.suscripciones set
    periodo_termina_en = greatest(coalesce(periodo_termina_en, now()), now()) + (p_dias || ' days')::interval,
    estado = case when estado = 'vitalicia' then 'vitalicia' else 'activa' end,
    actualizado_en = now()
  where user_id = p_user and estado <> 'vitalicia'
  returning periodo_termina_en into v_fecha;
  return v_fecha;
end;
$$;

-- Devuelve (creándolo si hace falta) el código de referido del usuario actual.
create or replace function public.mi_codigo_referido()
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cod text;
  v_try text;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select codigo_referido into v_cod from public.perfiles where id = v_uid;
  if v_cod is not null then return v_cod; end if;

  -- Genera uno único de 6 caracteres hex (sin depender de pgcrypto).
  for i in 1..30 loop
    v_try := upper(substr(md5(random()::text || clock_timestamp()::text || v_uid::text), 1, 6));
    begin
      update public.perfiles set codigo_referido = v_try where id = v_uid;
      return v_try;
    exception when unique_violation then
      -- intenta otro
    end;
  end loop;
  raise exception 'No se pudo generar el código';
end;
$$;
grant execute on function public.mi_codigo_referido() to authenticated;

-- Devuelve las claves de las misiones que el usuario YA cumple (para habilitar
-- el botón "Reclamar" solo cuando corresponde).
create or replace function public.misiones_cumplidas()
returns json
language sql stable security definer set search_path = public
as $$
  select coalesce(json_agg(m.clave), '[]'::json)
  from public.misiones m
  where m.activa and (
    case m.clave
      when 'perfil'          then exists (select 1 from public.perfiles p where p.id = auth.uid() and coalesce(p.nombre,'') <> '')
      when 'valor_hora'      then exists (select 1 from public.perfiles p where p.id = auth.uid() and p.valor_hora is not null)
      when 'tutorial'        then exists (select 1 from public.perfiles p where p.id = auth.uid() and p.tour_visto)
      when 'primer_hilo'     then exists (select 1 from public.hilos where user_id = auth.uid())
      when 'primer_insumo'   then exists (select 1 from public.insumos where user_id = auth.uid())
      when 'primer_proyecto' then exists (select 1 from public.proyectos where user_id = auth.uid())
      when 'primera_compra'  then exists (select 1 from public.compras_patron where user_id = auth.uid() and estado in ('pagada','entregada'))
      else false
    end
  );
$$;
grant execute on function public.misiones_cumplidas() to authenticated;

-- Reclama una misión si se cumple su condición y no fue reclamada antes.
create or replace function public.reclamar_mision(p_clave text)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.misiones%rowtype;
  v_ok  boolean := false;
  v_otorgado boolean := false;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into v_m from public.misiones where clave = p_clave and activa;
  if not found then return json_build_object('ok', false, 'error', 'Misión no encontrada'); end if;

  v_ok := case p_clave
    when 'perfil'          then exists (select 1 from public.perfiles p where p.id = v_uid and coalesce(p.nombre,'') <> '')
    when 'valor_hora'      then exists (select 1 from public.perfiles p where p.id = v_uid and p.valor_hora is not null)
    when 'tutorial'        then exists (select 1 from public.perfiles p where p.id = v_uid and p.tour_visto)
    when 'primer_hilo'     then exists (select 1 from public.hilos where user_id = v_uid)
    when 'primer_insumo'   then exists (select 1 from public.insumos where user_id = v_uid)
    when 'primer_proyecto' then exists (select 1 from public.proyectos where user_id = v_uid)
    when 'primera_compra'  then exists (select 1 from public.compras_patron where user_id = v_uid and estado in ('pagada','entregada'))
    else false
  end;

  if not v_ok then
    return json_build_object('ok', false, 'error', 'Aún no cumples esta misión', 'cumplida', false);
  end if;

  v_otorgado := public.otorgar_lanacoins(v_uid, v_m.recompensa, 'mision', p_clave);
  return json_build_object('ok', true, 'otorgado', v_otorgado, 'recompensa', v_m.recompensa,
                           'saldo', public.lanacoins_saldo(v_uid));
end;
$$;
grant execute on function public.reclamar_mision(text) to authenticated;

-- Registra que el usuario actual fue referido por el dueño de p_codigo.
create or replace function public.registrar_referido(p_codigo text)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ref uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select id into v_ref from public.perfiles where upper(codigo_referido) = upper(p_codigo);
  if v_ref is null then return json_build_object('ok', false, 'error', 'Código no válido'); end if;
  if v_ref = v_uid then return json_build_object('ok', false, 'error', 'No puedes usar tu propio código'); end if;
  if exists (select 1 from public.referidos where referido_id = v_uid) then
    return json_build_object('ok', false, 'error', 'Ya usaste un código de referido');
  end if;

  insert into public.referidos (referidor_id, referido_id, estado) values (v_ref, v_uid, 'registrado');
  perform public.otorgar_lanacoins(v_ref, 50, 'referido', v_uid::text);        -- al referidor
  perform public.otorgar_lanacoins(v_uid, 30, 'bono_bienvenida', v_ref::text); -- bienvenida
  return json_build_object('ok', true, 'saldo', public.lanacoins_saldo(v_uid));
end;
$$;
grant execute on function public.registrar_referido(text) to authenticated;

-- Canjea LanaCoins por días de acceso. Paquetes: 7=150, 15=300, 30=500.
create or replace function public.canjear_lanacoins(p_dias integer)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_costo integer;
  v_saldo integer;
  v_fecha timestamptz;
  v_estado text;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  v_costo := case p_dias when 7 then 150 when 15 then 300 when 30 then 500 else null end;
  if v_costo is null then return json_build_object('ok', false, 'error', 'Paquete no válido'); end if;

  select estado into v_estado from public.suscripciones where user_id = v_uid;
  if v_estado = 'vitalicia' then
    return json_build_object('ok', false, 'error', 'Ya tienes acceso de por vida 💛');
  end if;

  v_saldo := public.lanacoins_saldo(v_uid);
  if v_saldo < v_costo then
    return json_build_object('ok', false, 'error', 'No tienes suficientes LanaCoins', 'saldo', v_saldo);
  end if;

  insert into public.lanacoins_movimientos (user_id, cantidad, motivo, referencia)
  values (v_uid, -v_costo, 'canje_dias', gen_random_uuid()::text);
  v_fecha := public._extender_acceso(v_uid, p_dias);

  return json_build_object('ok', true, 'saldo', public.lanacoins_saldo(v_uid),
                           'dias', p_dias, 'nueva_fecha', v_fecha);
end;
$$;
grant execute on function public.canjear_lanacoins(integer) to authenticated;

-- (Servidor) Recompensa una compra de patrón de PAGO: +25 LanaCoins y +30
-- días de acceso (una vez por compra). No aplica a patrones gratis.
create or replace function public.recompensar_compra_patron(p_user uuid, p_compra_id text, p_monto numeric)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_user is null or coalesce(p_monto, 0) <= 0 then return; end if;

  perform public.otorgar_lanacoins(p_user, 25, 'compra_patron', p_compra_id);

  -- +30 días (idempotente por compra).
  begin
    insert into public.recompensas_otorgadas (user_id, clave) values (p_user, 'dias_compra:' || p_compra_id);
    perform public._extender_acceso(p_user, 30);
  exception when unique_violation then
    -- ya se otorgaron los días de esta compra
  end;
end;
$$;
grant execute on function public.recompensar_compra_patron(uuid, text, numeric) to service_role;

-- (Servidor) +100 LanaCoins por un pago de suscripción.
create or replace function public.recompensar_pago_suscripcion(p_user uuid, p_ref text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_user is null then return; end if;
  perform public.otorgar_lanacoins(p_user, 100, 'suscripcion', p_ref);
end;
$$;
grant execute on function public.recompensar_pago_suscripcion(uuid, text) to service_role;

-- (Servidor) Marca a un referido como "activo" (ya pagó) y premia al referidor
-- con +150 LanaCoins, una sola vez.
create or replace function public.referido_se_activo(p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_ref uuid;
begin
  update public.referidos set estado = 'activo'
  where referido_id = p_user and estado = 'registrado'
  returning referidor_id into v_ref;
  if v_ref is not null then
    perform public.otorgar_lanacoins(v_ref, 150, 'referido_activo', p_user::text);
  end if;
end;
$$;
grant execute on function public.referido_se_activo(uuid) to service_role;
