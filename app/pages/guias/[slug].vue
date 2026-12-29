<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const slug = useRoute().params.slug as string
const guia = GUIAS.find(g => g.slug === slug)!
if (!guia) throw createError({ statusCode: 404, statusMessage: 'Guía no encontrada', fatal: true })

const otras = GUIAS.filter(g => g.slug !== slug).slice(0, 3)
const ruta = `/guias/${slug}`

useSeo(() => ({
  titulo: `${guia.seo} | Nuditos`,
  descripcion: guia.descripcion,
  ruta,
  tipo: 'article',
  imagen: '/og/calculadora.jpg',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([['Nuditos', '/'], ['Guías', '/guias'], [guia.titulo, ruta]]),
      {
        '@type': 'Article',
        headline: guia.titulo,
        description: guia.descripcion,
        image: `${SITIO}/og/calculadora.jpg`,
        datePublished: guia.fecha,
        dateModified: guia.fecha,
        inLanguage: 'es',
        mainEntityOfPage: SITIO + ruta,
        author: { '@type': 'Organization', name: 'Nuditos', url: SITIO },
        publisher: { '@id': `${SITIO}/#org`, '@type': 'Organization', name: 'Nuditos', logo: `${SITIO}/nuditos-logo.png` },
      },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <article style="max-width:720px;margin:0 auto;padding:clamp(28px,5vw,56px) 22px 20px">
      <NuxtLink to="/guias" style="font-size:14px;font-weight:700;color:#7d7368">← Todas las guías</NuxtLink>
      <h1 style="margin:14px 0 0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:clamp(30px,5vw,44px);line-height:1.08;letter-spacing:-.02em;color:#4A443D">{{ guia.titulo }}</h1>
      <p style="margin:10px 0 0;font-size:14px;color:#9A9085">{{ guia.minutos }} min de lectura</p>
      <!-- Contenido propio y fijo (shared/utils/guias.ts), no viene de usuarias. -->
      <div class="articulo" style="margin-top:14px" v-html="guia.html" />

      <div style="margin-top:40px;padding:26px;border-radius:24px;background:#4E7A4A;color:#EAF3E7;text-align:center">
        <p style="margin:0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:24px;line-height:1.2;color:#fff">Deja que Nuditos lleve la cuenta</p>
        <p style="margin:8px auto 18px;max-width:30em;line-height:1.55">Registra tus hilos y tus horas, y la app calcula sola cuánto te costó cada pieza. 14 días gratis, sin tarjeta.</p>
        <a href="/" style="display:inline-block;padding:13px 24px;border-radius:16px;background:#fff;color:#4E7A4A;font-weight:800">Conocer Nuditos</a>
      </div>

      <h2 style="margin:40px 0 0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:22px;color:#4A443D">Sigue leyendo</h2>
      <ul style="margin:10px 0 0;padding:0;list-style:none">
        <li v-for="g in otras" :key="g.slug" style="padding:10px 0;border-top:1px solid #ECE3D6">
          <NuxtLink :to="`/guias/${g.slug}`" style="font-weight:700;color:#C06B86">{{ g.emoji }} {{ g.titulo }}</NuxtLink>
        </li>
      </ul>
    </article>
  </TiendaShell>
</template>
