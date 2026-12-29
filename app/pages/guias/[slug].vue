<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const slug = useRoute().params.slug as string
const guia = GUIAS.find(g => g.slug === slug)!
if (!guia) throw createError({ statusCode: 404, statusMessage: 'Guía no encontrada', fatal: true })

const otras = GUIAS.filter(g => g.slug !== slug).map(g => ({ a: `/guias/${g.slug}`, emoji: g.emoji, titulo: g.titulo }))
const ruta = `/guias/${slug}`

useSeo(() => ({
  titulo: `${guia.seo} | NuditosCol`,
  descripcion: guia.descripcion,
  ruta,
  tipo: 'article',
  imagen: '/og/calculadora.jpg',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([['NuditosCol', '/'], ['Guías', '/guias'], [guia.titulo, ruta]]),
      {
        '@type': 'Article',
        headline: guia.titulo,
        description: guia.descripcion,
        image: `${SITIO}/og/calculadora.jpg`,
        datePublished: guia.fecha,
        dateModified: guia.fecha,
        inLanguage: 'es',
        mainEntityOfPage: SITIO + ruta,
        author: ORGANIZACION,
        publisher: ORGANIZACION,
      },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <PortadaHilo color="#FBE9C9">
      <div class="art-hero">
        <NuxtLink to="/guias" class="volver">← Todas las guías</NuxtLink>
        <h1>{{ guia.titulo }}</h1>
        <span class="ph-chip">{{ guia.emoji }} {{ guia.minutos }} min de lectura</span>
      </div>
    </PortadaHilo>
    <article style="max-width:720px;margin:0 auto;padding:10px 22px 20px">
      <!-- Contenido propio y fijo (shared/utils/guias.ts), no viene de usuarias. -->
      <div class="articulo" data-entra style="margin-top:14px" v-html="guia.html" />

      <CierreArticulo />

      <h2 data-entra style="margin:40px 0 16px;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:26px;color:#4A443D">Sigue leyendo</h2>
      <TarjetasColor :items="otras" />
    </article>
  </TiendaShell>
</template>
