-- =====================================================================
-- NUDITOSCOL · Blog
-- Ejecutar UNA VEZ en el SQL Editor de Supabase. Se puede repetir sin daño.
-- Requiere tienda-patrones.sql (usa es_admin() y tocar_actualizado_en()).
-- =====================================================================
-- Se escribe desde admin.nuditoscol.com → Blog (el texto va en Markdown) y se
-- lee en www.nuditoscol.com/blog. Los borradores solo los ve el admin.
-- =====================================================================

create table if not exists public.blog (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  titulo          text not null,
  titulo_seo      text,                       -- el que sale en Google; null = titulo
  descripcion     text,                       -- la que sale en Google y en las tarjetas
  contenido       text not null default '',   -- Markdown
  portada         text,                       -- ruta en el bucket 'blog'
  portada_alt     text,
  estado          text not null default 'borrador',
  publicado_en    timestamptz,                -- primera vez que se publicó
  creado_por      uuid default auth.uid() references auth.users(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint blog_estado_chk check (estado in ('borrador', 'publicado')),
  constraint blog_publicado_chk check (estado <> 'publicado' or publicado_en is not null)
);

create index if not exists blog_publicado_idx on public.blog (publicado_en desc) where estado = 'publicado';

drop trigger if exists blog_touch on public.blog;
create trigger blog_touch
  before update on public.blog
  for each row execute function public.tocar_actualizado_en();

-- ---------- RLS ----------
alter table public.blog enable row level security;

drop policy if exists "blog lectura publica" on public.blog;
create policy "blog lectura publica" on public.blog
  for select to anon, authenticated
  using (estado = 'publicado' or public.es_admin());

drop policy if exists "blog admin escribe" on public.blog;
create policy "blog admin escribe" on public.blog
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- ---------- Storage: fotos públicas; solo el admin sube y borra ----------
insert into storage.buckets (id, name, public)
values ('blog', 'blog', true)
on conflict (id) do nothing;

drop policy if exists "blog fotos lectura publica" on storage.objects;
create policy "blog fotos lectura publica"
on storage.objects for select
using (bucket_id = 'blog');

drop policy if exists "blog fotos admin escribe" on storage.objects;
create policy "blog fotos admin escribe"
on storage.objects for all to authenticated
using (bucket_id = 'blog' and public.es_admin())
with check (bucket_id = 'blog' and public.es_admin());
