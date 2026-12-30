<script setup lang="ts">
// En qué se va el costo de un proyecto. Los tres colores son fijos (no siguen el
// color elegido) y están revisados para daltonismo, de día y de noche.
const props = defineProps<{ costo: CostoProyecto }>()
const partes = computed(() => [
  { id: 'hilos', nombre: 'Hilos', valor: props.costo.hilos },
  { id: 'insumos', nombre: 'Insumos', valor: props.costo.insumos },
  { id: 'tiempo', nombre: 'Tu tiempo', valor: props.costo.tiempo },
])
</script>

<template>
  <div>
    <div class="flex h-3 gap-[2px]" aria-hidden="true">
      <template v-for="p in partes" :key="p.id">
        <i v-if="p.valor > 0" class="tramo" :class="p.id" :style="{ flexGrow: p.valor }" />
      </template>
    </div>
    <dl class="mt-3 grid grid-cols-3 gap-2">
      <div v-for="p in partes" :key="p.id" class="min-w-0">
        <dt class="flex items-center gap-1.5 text-sm text-texto2"><i class="h-2.5 w-2.5 shrink-0 rounded-full" :class="p.id" aria-hidden="true" /> {{ p.nombre }}</dt>
        <dd class="font-titulo text-lg font-extrabold leading-tight">{{ p.valor > 0 ? dineroRedondo(p.valor) : '—' }}</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.tramo { flex-basis: 0; min-width: 8px; border-radius: 4px; transition: flex-grow .5s ease; }
.hilos { background: #B9577A; }
.insumos { background: #C48412; }
.tiempo { background: #3B7FB8; }
html.oscuro .hilos { background: #D0708F; }
html.oscuro .insumos { background: #BE8420; }
html.oscuro .tiempo { background: #4A8FCB; }
</style>
