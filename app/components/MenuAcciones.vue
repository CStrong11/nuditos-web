<script setup lang="ts">
// Menú ⋯ de los detalles. «Eliminar» vive aquí para que no quede tan a la mano.
defineProps<{ editarA?: string }>()
defineEmits<{ editar: [], eliminar: [] }>()
const abierto = ref(false)
const raiz = ref<HTMLElement | null>(null)
const boton = ref<HTMLButtonElement | null>(null)
function fuera(e: Event) { if (!raiz.value?.contains(e.target as Node)) abierto.value = false }
function cerrar() { if (abierto.value) { abierto.value = false; boton.value?.focus() } }
onMounted(() => document.addEventListener('pointerdown', fuera))
onBeforeUnmount(() => document.removeEventListener('pointerdown', fuera))
</script>

<template>
  <div ref="raiz" class="relative" @keydown.esc="cerrar">
    <button
      ref="boton" type="button" aria-label="Más opciones" :aria-expanded="abierto"
      class="flex h-11 w-11 items-center justify-center rounded-full bg-blanco text-rosa"
      @click="abierto = !abierto"
    >
      <IconoApp n="puntos" :z="26" stroke-width="3.6" />
    </button>
    <div v-if="abierto" class="tarjeta absolute right-0 top-12 z-20 w-44 overflow-hidden p-1.5 shadow-lg" @click="abierto = false">
      <NuxtLink v-if="editarA" :to="editarA" class="opcion text-texto"><IconoApp n="editar" :z="19" /> Editar</NuxtLink>
      <button v-else type="button" class="opcion text-texto" @click="$emit('editar')"><IconoApp n="editar" :z="19" /> Editar</button>
      <button type="button" class="opcion text-poco-text" @click="$emit('eliminar')"><IconoApp n="basura" :z="19" /> Eliminar</button>
    </div>
  </div>
</template>

<style scoped>
.opcion { @apply flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left font-bold hover:bg-crema; }
</style>
