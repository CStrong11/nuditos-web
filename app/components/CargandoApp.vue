<script setup lang="ts">
withDefaults(defineProps<{ texto?: string }>(), { texto: 'Cargando…' })
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-14 text-texto2" role="status">
    <OvilloColor color="#B2D6B8" :z="54" class="rueda" />
    <p class="font-bold">{{ texto }}</p>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) { .rueda { animation: rueda 1.5s cubic-bezier(.45, .05, .55, .95) infinite alternate; } }
@keyframes rueda { from { transform: translateX(-26px) rotate(-150deg); } to { transform: translateX(26px) rotate(150deg); } }
</style>
