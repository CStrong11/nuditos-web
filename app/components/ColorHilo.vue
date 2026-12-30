<script setup lang="ts">
// Elegir el color tocando, sin saber de códigos. Lo que ya estuviera guardado
// (aunque sea un nombre) se conserva mientras no se toque otro.
const color = defineModel<string>({ default: '' })
const COLORES = [
  ['#FFFFFF', 'Blanco'], ['#F3E3C8', 'Crudo'], ['#F2C94C', 'Amarillo'], ['#E98A4B', 'Naranja'], ['#C8443F', 'Rojo'],
  ['#F0A9BF', 'Rosado'], ['#B9578A', 'Fucsia'], ['#A58BC9', 'Lila'], ['#8DBBDD', 'Celeste'], ['#34629B', 'Azul'],
  ['#93C49A', 'Verde claro'], ['#4F7F52', 'Verde'], ['#8A5A3C', 'Café'], ['#9A9A9A', 'Gris'], ['#2F2B2A', 'Negro'],
] as const
const igual = (c: string) => color.value.trim().toUpperCase() === c
const hex = computed(() => /^#[0-9a-f]{6}$/i.test(color.value.trim()) ? color.value.trim() : '#F0A9BF')
const propio = computed(() => !!color.value.trim() && !COLORES.some(([c]) => igual(c)))
</script>

<template>
  <fieldset>
    <legend class="mb-2 text-sm text-texto2">Color (opcional)</legend>
    <div class="flex flex-wrap gap-2">
      <button
        v-for="[c, nombre] in COLORES" :key="c" type="button" :aria-label="nombre" :title="nombre" :aria-pressed="igual(c)"
        class="rounded-full p-0.5" :class="igual(c) ? 'ring-[3px] ring-rosa' : ''" @click="color = igual(c) ? '' : c"
      >
        <OvilloColor :color="c" :z="36" />
      </button>
      <label
        class="relative flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-borde bg-blanco pl-1 pr-3.5 text-sm font-bold text-rosa"
        :class="propio ? 'ring-[3px] ring-rosa' : ''"
      >
        <OvilloColor v-if="propio" :color="color" :z="30" /><IconoApp v-else n="mas" :z="20" class="ml-1.5" /> Otro
        <input type="color" :value="hex" class="absolute inset-0 cursor-pointer opacity-0" aria-label="Elegir otro color" @input="color = ($event.target as HTMLInputElement).value.toUpperCase()">
      </label>
    </div>
    <button v-if="color" type="button" class="mt-2 py-1 text-sm font-bold text-rosa" @click="color = ''">Quitar color</button>
  </fieldset>
</template>
