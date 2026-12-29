<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const supabase = useSupabaseClient()
const { public: { fotosVercel } } = useRuntimeConfig()
const slug = useRoute().params.slug as string

const { data } = await useAsyncData(`blog-${slug}`, async () => {
  const [uno, otros] = await Promise.all([
    supabase.from('blog').select('*').eq('slug', slug).eq('estado', 'publicado').maybeSingle(),
    supabase.from('blog').select('slug, titulo').eq('estado', 'publicado').neq('slug', slug).order('publicado_en', { ascending: false }).limit(3),
  ])
  if (uno.error && !faltaTabla(uno.error)) throw uno.error
  const fila = uno.data as FilaBlog | null
  if (!fila) return null
  const { contenido, ...a } = fila
  return {
    a,
    html: await htmlArticulo(contenido, fotosVercel),
    minutos: minutosLectura(contenido),
    otros: (otros.data ?? []) as { slug: string, titulo: string }[],
  }
})
if (import.meta.server && !data.value) setResponseStatus(useRequestEvent()!, 404)

const a = computed(() => data.value?.a)
const sigue = computed(() => [
  ...(data.value?.otros ?? []).map(o => ({ a: `/blog/${o.slug}`, texto: o.titulo })),
  ...GUIAS.map(g => ({ a: `/guias/${g.slug}`, texto: `${g.emoji} ${g.titulo}` })),
].slice(0, 4))

useSeo(() => {
  const ruta = `/blog/${slug}`
  const p = a.value
  if (!p) return { titulo: 'Artículo no encontrado — NuditosCol', ruta, indexar: false }
  const imagen = p.portada ? supabase.storage.from('blog').getPublicUrl(p.portada).data.publicUrl : undefined
  return {
    titulo: `${p.titulo_seo || p.titulo} | NuditosCol`,
    descripcion: p.descripcion ?? undefined,
    ruta,
    imagen,
    tipo: 'article',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        migas([[MARCA, '/'], ['Blog', '/blog'], [p.titulo, ruta]]),
        {
          '@type': 'BlogPosting',
          headline: p.titulo,
          description: p.descripcion,
          ...(imagen ? { image: imagen } : {}),
          datePublished: p.publicado_en,
          dateModified: p.actualizado_en,
          inLanguage: 'es',
          mainEntityOfPage: SITIO + ruta,
          isPartOf: { '@id': `${SITIO}/blog#blog` },
          author: ORGANIZACION,
          publisher: ORGANIZACION,
        },
      ],
    },
  }
})
</script>

<template>
  <TiendaShell solo-es>
    <article class="pag">
      <NuxtLink to="/blog" class="volver">← Blog</NuxtLink>

      <div v-if="!data || !a" class="nada">No encontramos este artículo. Puede que ya no esté publicado.</div>

      <template v-else>
        <h1>{{ a.titulo }}</h1>
        <p class="meta">
          <time :datetime="a.publicado_en!">{{ fechaLarga(a.publicado_en!) }}</time> · {{ data.minutos }} min de lectura
        </p>
        <FotoLiviana v-if="a.portada" bucket="blog" :path="a.portada" :alt="a.portada_alt ?? ''" prioridad tamanos="(min-width: 760px) 676px, 92vw" class="portada" />
        <!-- Markdown del panel con el HTML desactivado (app/utils/blog.ts). -->
        <div class="articulo articulo-blog" v-html="data.html" />

        <CierreArticulo />

        <h2 class="sub">Sigue leyendo</h2>
        <ul class="otros">
          <li v-for="o in sigue" :key="o.a"><NuxtLink :to="o.a">{{ o.texto }}</NuxtLink></li>
        </ul>
      </template>
    </article>
  </TiendaShell>
</template>

<style scoped>
.pag { max-width: 720px; margin: 0 auto; padding: clamp(28px, 5vw, 56px) 22px 20px; }
.volver { font-size: 14px; font-weight: 700; color: #7d7368; }
.nada { margin-top: 14px; padding: 56px 22px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; text-align: center; color: #7d7368; }
h1 { margin: 14px 0 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(30px, 5vw, 44px); line-height: 1.08; letter-spacing: -.02em; overflow-wrap: anywhere; }
.meta { margin: 10px 0 0; font-size: 14px; color: #7d7368; }
.portada { display: block; width: 100%; margin-top: 22px; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 24px; background: #F9EFE6; }
.pag .articulo { margin-top: 22px; }
.sub { margin: 40px 0 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 22px; }
.otros { margin: 10px 0 0; padding: 0; list-style: none; }
.otros li { padding: 10px 0; border-top: 1px solid #ECE3D6; }
.otros a { font-weight: 700; color: #C06B86; }
</style>
