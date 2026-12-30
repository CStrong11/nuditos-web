<script setup lang="ts">
// Calificación en estrellas, con decimales (4,3 llena la quinta un 30 %).
const props = defineProps<{ valor: number; tam?: number }>()
const ancho = computed(() => `${(props.valor / 5) * 100}%`)
</script>

<template>
  <span class="estrellas" role="img" :aria-label="`${valor} / 5`" :style="{ fontSize: `${tam ?? 16}px` }">
    <span aria-hidden="true">★★★★★</span>
    <span class="llenas" aria-hidden="true" :style="{ width: ancho }">★★★★★</span>
  </span>
</template>

<style scoped>
.estrellas { position: relative; display: inline-block; line-height: 1; letter-spacing: .06em; color: #E5DACB; white-space: nowrap; }
.llenas { position: absolute; left: 0; top: 0; overflow: hidden; color: #E0A33A; }
</style>
