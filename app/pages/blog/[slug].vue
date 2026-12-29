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
  ...(data.value?.otros ?? []).map(o => ({ a: `/blog/${o.slug}`, emoji: '🧶', titulo: o.titulo })),
  ...GUIAS.map(g => ({ a: `/guias/${g.slug}`, emoji: g.emoji, titulo: g.titulo })),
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
    <PortadaHilo color="#FBE9C9">
      <div class="art-hero">
        <NuxtLink to="/blog" class="volver">← Blog</NuxtLink>
        <template v-if="data && a">
          <h1>{{ a.titulo }}</h1>
          <span class="ph-chip"><time :datetime="a.publicado_en!">{{ fechaLarga(a.publicado_en!) }}</time> · {{ data.minutos }} min de lectura</span>
        </template>
        <h1 v-else>No encontramos este artículo</h1>
      </div>
    </PortadaHilo>
    <article class="pag">
      <div v-if="!data || !a" class="nada">Puede que ya no esté publicado. Mira los demás en el <NuxtLink to="/blog">blog</NuxtLink>.</div>

      <template v-else>
        <FotoLiviana v-if="a.portada" bucket="blog" :path="a.portada" :alt="a.portada_alt ?? ''" prioridad tamanos="(min-width: 760px) 676px, 92vw" class="portada" data-entra />
        <!-- Markdown del panel con el HTML desactivado (app/utils/blog.ts). -->
        <div class="articulo articulo-blog" data-entra v-html="data.html" />

        <CierreArticulo />

        <h2 class="sub" data-entra>Sigue leyendo</h2>
        <TarjetasColor :items="sigue" />
      </template>
    </article>
  </TiendaShell>
</template>

<style scoped>
.pag { max-width: 720px; margin: 0 auto; padding: 10px 22px 20px; }
.nada a { font-weight: 800; color: #A94F6D; }
.nada { margin-top: 14px; padding: 56px 22px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; text-align: center; color: #7d7368; }
.portada { display: block; width: 100%; margin-top: 22px; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 24px; background: #F9EFE6; }
.pag .articulo { margin-top: 22px; }
.sub { margin: 40px 0 16px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 26px; }
</style>
