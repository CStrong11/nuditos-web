<script setup lang="ts">
// Lo que se ve cuando no hay nada que mostrar (o algo falló).
withDefaults(defineProps<{ titulo: string, texto?: string, personaje?: string }>(), { personaje: 'pinguino-rosa' })
</script>

<template>
  <div class="mx-auto max-w-xs py-8 text-center">
    <img :src="`/personajes/${personaje}.svg`" alt="" class="mx-auto h-28 w-auto">
    <h2 class="mt-3 text-xl font-extrabold">{{ titulo }}</h2>
    <p v-if="texto" class="mt-1 text-texto2">{{ texto }}</p>
    <div class="mt-4"><slot /></div>
  </div>
</template>
