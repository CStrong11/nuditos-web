<script setup lang="ts">
// Franja que ofrece la página en el idioma del navegador. El sitio siempre abre
// en español (o en el idioma ya elegido) y nunca cambia solo.
import { IDIOMAS, type Idioma } from '~/composables/useTiendaI18n'

const props = defineProps<{ idioma: Idioma }>()
const emit = defineEmits<{ cambiar: [idioma: Idioma] }>()

const VER_EN: Record<Idioma, string> = { es: 'Ver en español', en: 'View in English', pt: 'Ver em português', fr: 'Voir en français' }
const CERRADO = 'nuditos_aviso_cerrado'
const delNavegador = ref<Idioma | null>(null)
const sugerido = computed(() => delNavegador.value !== props.idioma ? delNavegador.value : null)

onMounted(() => {
  if (localStorage.getItem('nuditos_idioma') || sessionStorage.getItem(CERRADO)) return
  const nav = (navigator.language || 'es').slice(0, 2).toLowerCase() as Idioma
  if (IDIOMAS.includes(nav)) delNavegador.value = nav
})

function aceptar() {
  const l = sugerido.value!
  delNavegador.value = null
  emit('cambiar', l)
}
function cerrar() {
  delNavegador.value = null
  sessionStorage.setItem(CERRADO, '1')
}
</script>

<template>
  <div v-if="sugerido" class="aviso">
    <button type="button" :lang="sugerido" @click="aceptar">{{ VER_EN[sugerido] }} →</button>
    <button type="button" aria-label="Cerrar" @click="cerrar">✕</button>
  </div>
</template>

<style scoped>
.aviso { display: flex; justify-content: center; align-items: center; gap: 14px; padding: 9px 16px; background: #DCEDD8; }
.aviso button { border: 0; background: none; color: #3f6b3b; font-size: 14px; font-weight: 800; padding: 4px 8px; cursor: var(--np-cursor, pointer); }
</style>
