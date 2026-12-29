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
    <PortadaHilo color="#FBE9C9">
      <div class="g-hero">
        <span class="ph-chip">Gratis para leer</span>
        <h1>Guías para tejedoras que venden</h1>
        <p>Cortas y con números de verdad, para que cobres bien y tejer siga siendo lo bonito.</p>
      </div>
      <template #asoma>
        <img src="/nosotros/maira.webp" alt="" width="800" height="815" class="g-maira">
      </template>
    </PortadaHilo>
    <div class="g-lista">
      <TarjetasColor :items="TARJETAS_GUIAS" nivel="h2" />
    </div>
  </TiendaShell>
</template>

<style scoped>
.g-hero { max-width: 1000px; margin: 0 auto; padding-right: 430px; }
.g-maira { position: absolute; right: calc(50% - 510px); bottom: -6px; width: 370px; height: auto; }
.g-lista { max-width: 1044px; margin: 0 auto; padding: 28px 22px 20px; }
@media (max-width: 899px) { .g-hero { padding: 0 0 210px; } .g-maira { right: 0; left: 0; margin: 0 auto; bottom: -34px; width: 270px; } }
</style>
