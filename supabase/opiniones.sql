-- =====================================================================
-- NUDITOSCOL · Opiniones de patrones
-- Ejecutar UNA VEZ en el SQL Editor de Supabase. Se puede repetir sin daño.
-- Requiere tienda-patrones.sql (usa es_admin() y tocar_actualizado_en()).
-- =====================================================================
-- · A los 7 días de recibir un patrón, un correo invita a opinar (una vez).
-- · Solo opina quien lo recibió: se entra con el enlace de su compra y la
--   opinión la guarda el servidor (service_role), nunca el navegador.
-- · Se publica al instante. El admin puede ocultar spam, insultos o datos
--   personales, pero NO cambiar el texto ni las estrellas.
-- =====================================================================

create table if not exists public.opiniones_patron (
  id              uuid primary key default gen_random_uuid(),
  patron_id       uuid not null references public.patrones(id) on delete cascade,
  compra_id       uuid not null unique references public.compras_patron(id) on delete cascade,
  nombre          text not null,
  estrellas       smallint not null,
  comentario      text,
  visible         boolean not null default true,
  motivo_oculta   text,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint opiniones_estrellas_chk check (estrellas between 1 and 5),
  constraint opiniones_nombre_chk check (char_length(nombre) between 2 and 40),
  constraint opiniones_comentario_chk check (comentario is null or char_length(comentario) <= 600),
  -- Para ocultar una opinión hay que decir por qué, y "es mala" no es una razón.
  constraint opiniones_oculta_chk check (
    (visible and motivo_oculta is null)
    or (not visible and motivo_oculta is not null and motivo_oculta in ('spam', 'insultos', 'datos'))
  )
);

create index if not exists opiniones_patron_idx on public.opiniones_patron (patron_id, creado_en desc);

drop trigger if exists opiniones_touch on public.opiniones_patron;
create trigger opiniones_touch
  before update on public.opiniones_patron
  for each row execute function public.tocar_actualizado_en();

-- ---------- Compras: a quién ya se le pidió y quién no quiere más correos ----------
alter table public.compras_patron
  add column if not exists opinion_pedida_en timestamptz,
  add column if not exists sin_opiniones boolean not null default false;

-- ---------- Permisos ----------
alter table public.opiniones_patron enable row level security;

-- Por columnas: compra_id no sale nunca hacia el navegador, y el admin solo
-- puede tocar la visibilidad.
revoke all on public.opiniones_patron from anon, authenticated;
grant select (id, patron_id, nombre, estrellas, comentario, visible, motivo_oculta, creado_en)
  on public.opiniones_patron to anon, authenticated;
grant update (visible, motivo_oculta) on public.opiniones_patron to authenticated;
grant all on public.opiniones_patron to service_role;

drop policy if exists "opiniones lectura publica" on public.opiniones_patron;
create policy "opiniones lectura publica" on public.opiniones_patron
  for select to anon, authenticated
  using (visible or public.es_admin());

drop policy if exists "opiniones admin modera" on public.opiniones_patron;
create policy "opiniones admin modera" on public.opiniones_patron
  for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());
