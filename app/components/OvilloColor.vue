<script setup lang="ts">
// Un ovillo del color del hilo. El color lo escribe la persona: si no es válido,
// el navegador ignora el estilo y queda el celeste de `fill`.
withDefaults(defineProps<{ color?: string | null, z?: number }>(), { z: 50, color: null })
</script>

<template>
  <svg :width="z" :height="z" viewBox="0 0 32 32" aria-hidden="true" class="shrink-0">
    <circle cx="16" cy="16" r="14.5" fill="#BFD9EC" stroke="currentColor" stroke-opacity=".22" :style="color ? { fill: color } : undefined" />
    <g fill="none" stroke-linecap="round" stroke-width="1.7">
      <path d="M5 12C12 7 21 8 27 14M3.5 18C11 12 21 13 28 20M6.5 24C12 18 20 19 25 25.5" stroke="#000" stroke-opacity=".13" />
      <path d="M5 11C12 6 21 7 27 13M3.5 17C11 11 21 12 28 19M6.5 23C12 17 20 18 25 25" stroke="#fff" stroke-opacity=".55" />
    </g>
  </svg>
</template>
