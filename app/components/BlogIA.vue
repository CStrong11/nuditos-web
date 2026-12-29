<script setup lang="ts">
// Paso 1 de un artículo nuevo: pedirle el borrador a una IA y pegarlo aquí.
const props = defineProps<{ publicados: string[] }>()
const emit = defineEmits<{ cargar: [borrador: Borrador] }>()

const tema = ref('')
const respuesta = ref('')
const copiado = ref(false)
const manual = ref('') // si el navegador no deja copiar, se muestra para copiar a mano
const error = ref<string | null>(null)

async function copiar() {
  const texto = instruccionesIA(tema.value, props.publicados)
  try {
    await navigator.clipboard.writeText(texto)
    copiado.value = true
    setTimeout(() => { copiado.value = false }, 2500)
  } catch {
    manual.value = texto
  }
}
function cargar() {
  const b = leerBorrador(respuesta.value)
  if (!b.contenido) { error.value = 'Pega primero la respuesta completa de la IA.'; return }
  error.value = null
  emit('cargar', b)
}
</script>

<template>
  <details class="mb-5 rounded-2xl border border-borde bg-blanco p-4" open>
    <summary class="cursor-pointer font-semibold">✨ Empezar con un borrador de IA</summary>
    <label class="mt-3 block text-sm text-texto2">
      1. ¿Sobre qué es el artículo?
      <input v-model="tema" placeholder="Ej. cómo elegir el hilo para tu primer amigurumi" class="campo mt-1">
    </label>
    <button type="button" class="mt-2 rounded-xl border border-rosa px-4 py-2 text-sm font-semibold text-rosa disabled:opacity-40" :disabled="!tema.trim()" @click="copiar">
      {{ copiado ? '¡Copiado! Pégalo en tu IA' : 'Copiar instrucciones para la IA' }}
    </button>
    <textarea v-if="manual" :value="manual" readonly rows="5" class="campo mt-2 text-xs" aria-label="Instrucciones para la IA" @focus="($event.target as HTMLTextAreaElement).select()" />
    <label class="mt-4 block text-sm text-texto2">
      2. Pega aquí lo que te respondió
      <textarea v-model="respuesta" rows="4" placeholder="TÍTULO: …" class="campo mt-1" />
    </label>
    <p v-if="error" class="mt-2 text-sm text-rosa">{{ error }}</p>
    <button type="button" class="mt-2 rounded-xl bg-rosa px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" :disabled="!respuesta.trim()" @click="cargar">
      Cargar borrador
    </button>
  </details>
</template>

<style scoped>
.campo {
  @apply w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 text-texto outline-none placeholder:text-texto2/60 focus:border-rosa;
}
</style>
