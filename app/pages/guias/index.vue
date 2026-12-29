<script setup lang="ts">
definePageMeta({ layout: false })
useSeo(() => ({
  titulo: 'Guías para vender amigurumis y crochet | NuditosCol',
  descripcion: 'Guías cortas para tejedoras que venden: cuánto cobrar, cuánto vale tu hora, cuánto hilo gastas y cómo organizar tu inventario.',
  ruta: '/guias',
  imagen: '/og/calculadora.jpg',
  jsonLd: { '@context': 'https://schema.org', '@graph': [migas([['NuditosCol', '/'], ['Guías', '/guias']])] },
}))
</script>

<template>
  <TiendaShell solo-es>
    <div style="max-width:900px;margin:0 auto;padding:clamp(36px,6vw,70px) 22px 30px">
      <h1 style="margin:0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:clamp(32px,5vw,50px);line-height:1.06;letter-spacing:-.02em;color:#4A443D">Guías para tejedoras que venden</h1>
      <p style="margin:12px 0 0;font-size:18px;line-height:1.6;color:#7d7368;max-width:36em">Cortas y con números de verdad, para que cobres bien y tejer siga siendo lo bonito.</p>

      <NuxtLink to="/calculadora-precio-amigurumi" class="g-calc">
        <span style="font-size:34px">🧮</span>
        <span><strong>Calculadora de precio</strong><br>Pon tus materiales y horas, y mira cuánto cobrar.</span>
      </NuxtLink>

      <div class="g-lista">
        <NuxtLink v-for="g in GUIAS" :key="g.slug" :to="`/guias/${g.slug}`" class="g-card">
          <span style="font-size:30px">{{ g.emoji }}</span>
          <h2>{{ g.titulo }}</h2>
          <p>{{ g.descripcion }}</p>
          <span class="g-min">{{ g.minutos }} min de lectura</span>
        </NuxtLink>
      </div>
    </div>
  </TiendaShell>
</template>

<style scoped>
.g-calc { margin-top: 26px; display: flex; align-items: center; gap: 16px; padding: 18px 22px; border-radius: 22px; background: #F6D7E0; color: #7E3F55; line-height: 1.45; }
.g-lista { margin-top: 18px; display: grid; gap: 18px; }
@media (min-width: 720px) { .g-lista { grid-template-columns: 1fr 1fr; } }
.g-card { display: block; padding: 22px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; transition: transform .18s ease, border-color .18s ease; }
.g-card:hover { transform: translateY(-3px); border-color: #F0C9D6; }
.g-card h2 { margin: 8px 0 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 21px; line-height: 1.2; color: #4A443D; }
.g-card p { margin: 8px 0 0; font-size: 15px; line-height: 1.55; color: #7d7368; }
.g-min { display: inline-block; margin-top: 12px; font-size: 13px; font-weight: 700; color: #C06B86; }
</style>
