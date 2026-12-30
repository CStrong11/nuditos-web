<script setup lang="ts">
// Hilos e insumos son dos listas de la misma sección: Materiales.
const route = useRoute()
</script>

<template>
  <nav class="mb-4 flex rounded-2xl border border-borde bg-blanco p-1" aria-label="Materiales">
    <NuxtLink
      v-for="t in ([['/hilos', 'Hilos', 'hilos'], ['/insumos', 'Insumos', 'insumos']] as const)" :key="t[0]" :to="t[0]"
      class="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl font-bold"
      :class="route.path === t[0] ? 'bg-rosa text-sobre' : 'text-texto2'" :aria-current="route.path === t[0] ? 'page' : undefined"
    ><IconoApp :n="t[2]" :z="20" /> {{ t[1] }}</NuxtLink>
  </nav>
</template>
