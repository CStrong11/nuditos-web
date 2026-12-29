-- =====================================================================
-- NUDITOS · Catálogo por encargo (amigurumis y pedidos hechos a mano)
-- Ejecutar UNA VEZ en el SQL Editor de Supabase. Se puede repetir sin daño.
-- Requiere tienda-patrones.sql (usa es_admin() y tocar_actualizado_en()).
-- =====================================================================
-- Modelo:
--   · Maira sube productos desde admin.nuditoscol.com → Catálogo.
--   · La clienta cotiza en www.nuditoscol.com/catalogo y el pedido se envía
--     por WhatsApp (50% para iniciar, 50% al momento de la entrega).
--   · Aquí NO se guardan datos de la clienta: viajan solo en su mensaje.
-- =====================================================================

create table if not exists public.catalogo (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  titulo          text not null,
  descripcion     text,
  categoria       text,
  precio          numeric(12,0),                   -- COP; null = "a cotizar"
  precio_desde    boolean not null default false,  -- el precio es un "desde"
  tamano          text,                            -- ej. "18 cm de alto"
  tiempo_estimado text,                            -- ej. "8 a 10 días"
  fotos           text[] not null default '{}',    -- rutas en bucket 'catalogo'; la primera es la portada
  -- 'borrador' | 'publicado' | 'archivado'
  estado          text not null default 'borrador',
  destacado       boolean not null default false,
  creado_por      uuid default auth.uid() references auth.users(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint catalogo_estado_chk check (estado in ('borrador', 'publicado', 'archivado')),
  constraint catalogo_precio_chk check (precio is null or precio > 0)
);

create index if not exists catalogo_estado_idx on public.catalogo (estado);

drop trigger if exists catalogo_touch on public.catalogo;
create trigger catalogo_touch
  before update on public.catalogo
  for each row execute function public.tocar_actualizado_en();

-- ---------- Ajustes: una sola fila ----------
create table if not exists public.catalogo_ajustes (
  id        boolean primary key default true,
  whatsapp  text not null,          -- con indicativo y solo números: 573001234567
  constraint catalogo_ajustes_unica check (id),
  constraint catalogo_ajustes_whatsapp_chk check (whatsapp ~ '^[0-9]{10,15}$')
);
insert into public.catalogo_ajustes (id, whatsapp)
values (true, '573001809871')
on conflict (id) do nothing;

-- ---------- RLS ----------
alter table public.catalogo          enable row level security;
alter table public.catalogo_ajustes  enable row level security;

drop policy if exists "catalogo lectura publica" on public.catalogo;
create policy "catalogo lectura publica" on public.catalogo
  for select to anon, authenticated
  using (estado = 'publicado' or public.es_admin());

drop policy if exists "catalogo admin escribe" on public.catalogo;
create policy "catalogo admin escribe" on public.catalogo
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "catalogo ajustes lectura publica" on public.catalogo_ajustes;
create policy "catalogo ajustes lectura publica" on public.catalogo_ajustes
  for select to anon, authenticated
  using (true);

drop policy if exists "catalogo ajustes admin escribe" on public.catalogo_ajustes;
create policy "catalogo ajustes admin escribe" on public.catalogo_ajustes
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- ---------- Storage: fotos públicas; solo el admin sube y borra ----------
insert into storage.buckets (id, name, public)
values ('catalogo', 'catalogo', true)
on conflict (id) do nothing;

drop policy if exists "catalogo fotos lectura publica" on storage.objects;
create policy "catalogo fotos lectura publica"
on storage.objects for select
using (bucket_id = 'catalogo');

drop policy if exists "catalogo fotos admin escribe" on storage.objects;
create policy "catalogo fotos admin escribe"
on storage.objects for all to authenticated
using (bucket_id = 'catalogo' and public.es_admin())
with check (bucket_id = 'catalogo' and public.es_admin());
