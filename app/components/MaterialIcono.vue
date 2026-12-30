<script setup lang="ts">
// La cara de un hilo o un insumo en las listas: su foto, su ovillo o su botón.
withDefaults(defineProps<{ m: Pick<Material, 'tipo' | 'color' | 'imagen'>, z?: number }>(), { z: 44 })
</script>

<template>
  <img v-if="m.imagen" :src="m.imagen" alt="" class="shrink-0 rounded-xl object-cover" :style="{ width: `${z}px`, height: `${z}px` }">
  <OvilloColor v-else-if="m.tipo === 'hilo'" :color="m.color" :z="z" />
  <span v-else class="flex shrink-0 items-center justify-center rounded-xl bg-celeste text-texto" :style="{ width: `${z}px`, height: `${z}px`, ...estiloColor(m.color) }"><IconoApp n="insumos" :z="Math.round(z / 2)" /></span>
</template>
