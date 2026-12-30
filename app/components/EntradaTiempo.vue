<script setup lang="ts">
// Horas y minutos por separado: nadie tiene que pensar en «1,5 horas».
const minutos = defineModel<number>({ default: 0 })
const partes = computed(() => ({ h: Math.floor(minutos.value / 60), m: Math.round(minutos.value % 60) }))
function pon(cual: 'h' | 'm', e: Event) {
  const v = Math.max(0, Math.floor(Number((e.target as HTMLInputElement).value) || 0))
  minutos.value = cual === 'h' ? v * 60 + partes.value.m : partes.value.h * 60 + v
}
</script>

<template>
  <div class="flex gap-3">
    <label v-for="c in (['h', 'm'] as const)" :key="c" class="flex flex-1 items-center gap-2 rounded-2xl border border-borde bg-blanco px-4 py-2.5 focus-within:border-rosa">
      <input
        :value="partes[c] || ''" type="number" inputmode="numeric" min="0" step="1" placeholder="0"
        class="font-titulo font-extrabold leading-tight w-full min-w-0 bg-transparent text-2xl outline-none" @change="pon(c, $event)"
      >
      <span class="text-sm font-bold text-texto2">{{ c === 'h' ? 'horas' : 'min' }}</span>
    </label>
  </div>
</template>
