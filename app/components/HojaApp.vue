<script setup lang="ts">
// Hoja que sube desde abajo (en computador, una ventana al centro).
defineProps<{ titulo: string }>()
const emit = defineEmits<{ cerrar: [] }>()
const hoja = ref<HTMLElement | null>(null)
let antes: HTMLElement | null = null
const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('cerrar') }
onMounted(() => {
  antes = document.activeElement as HTMLElement | null
  hoja.value?.focus()
  document.addEventListener('keydown', tecla)
  document.documentElement.style.overflow = 'hidden'
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', tecla)
  document.documentElement.style.overflow = ''
  antes?.focus?.()
})
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center" @click.self="$emit('cerrar')">
    <div ref="hoja" role="dialog" aria-modal="true" :aria-label="titulo" tabindex="-1" class="hoja w-full max-w-md rounded-t-3xl bg-crema px-5 outline-none sm:rounded-3xl">
      <div class="sticky top-0 z-10 -mx-5 flex items-center justify-between gap-3 bg-crema px-5 pb-3 pt-4">
        <h2 class="text-xl font-extrabold">{{ titulo }}</h2>
        <button type="button" aria-label="Cerrar" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blanco text-texto2" @click="$emit('cerrar')"><IconoApp n="cerrar" :z="20" /></button>
      </div>
      <slot />
    </div>
  </div>
</template>
