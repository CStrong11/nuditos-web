<script setup lang="ts">
// Panel del catálogo por encargo (admin.nuditoscol.com/panel/catalogo).
definePageMeta({ layout: false })
useHead({ title: 'Catálogo — Admin NuditosCol' })

const supabase = useSupabaseClient()

const { data, refresh } = await useAsyncData('admin-catalogo', async () => {
  const { data, error } = await supabase.from('catalogo').select('*').order('creado_en', { ascending: false })
  if (faltaTabla(error)) return { productos: [] as FilaCatalogo[], falta: true }
  if (error) throw error
  return { productos: (data ?? []) as FilaCatalogo[], falta: false }
})
const productos = computed(() => data.value?.productos ?? [])
const publicados = computed(() => productos.value.filter(p => p.estado === 'publicado').length)

const BADGE: Record<string, string> = {
  borrador: 'bg-crema text-texto2',
  publicado: 'bg-verde-bg text-verde-text',
  archivado: 'bg-crema text-texto2/60',
}

// --- WhatsApp donde llegan los pedidos ---
const { data: whatsapp } = await useWhatsappCatalogo()
const editando = ref(false)
const numero = ref('')
const errorNumero = ref<string | null>(null)
const guardando = ref(false)

function editar() {
  numero.value = whatsapp.value
  errorNumero.value = null
  editando.value = true
}
async function guardarNumero() {
  const limpio = normalizarWhatsapp(numero.value)
  if (!limpio) { errorNumero.value = 'Escribe el número completo, por ejemplo 300 123 4567.'; return }
  guardando.value = true
  // `select` confirma que la fila cambió: sin permiso, Supabase no da error.
  const { data, error } = await supabase.from('catalogo_ajustes').update({ whatsapp: limpio } as never).eq('id', true).select('whatsapp')
  guardando.value = false
  if (error || !data?.length) { errorNumero.value = 'No se pudo guardar. Intenta de nuevo.'; return }
  whatsapp.value = limpio
  editando.value = false
}
onMounted(() => refresh())
</script>

<template>
  <AdminShell>
    <div class="mb-6 flex items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-texto">Catálogo</h1>
        <p class="mt-0.5 text-sm text-texto2">{{ publicados }} {{ publicados === 1 ? 'publicado' : 'publicados' }} · hechos a mano, por encargo</p>
      </div>
      <NuxtLink to="/panel/catalogo/nuevo" class="shrink-0 rounded-2xl bg-rosa px-4 py-2.5 text-sm font-semibold text-white">+ Nuevo producto</NuxtLink>
    </div>

    <p v-if="data?.falta" class="mb-4 rounded-2xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">
      Falta activar el catálogo en la base de datos: ejecuta <strong>supabase/catalogo.sql</strong> en Supabase.
    </p>

    <!-- WhatsApp -->
    <div class="mb-5 rounded-2xl border border-borde bg-blanco p-4">
      <div v-if="!editando" class="flex items-center justify-between gap-3">
        <p class="text-sm text-texto2">Los pedidos llegan al WhatsApp <strong class="whitespace-nowrap text-texto">+{{ whatsapp }}</strong></p>
        <button class="shrink-0 text-sm font-semibold text-rosa" @click="editar">Cambiar</button>
      </div>
      <form v-else @submit.prevent="guardarNumero">
        <label class="block text-sm text-texto2">
          WhatsApp donde llegan los pedidos
          <input v-model="numero" type="tel" class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 text-texto outline-none focus:border-rosa">
        </label>
        <p v-if="errorNumero" class="mt-2 text-sm text-rosa">{{ errorNumero }}</p>
        <div class="mt-3 flex gap-2">
          <button type="button" class="rounded-xl border border-borde px-4 py-2 text-sm font-medium text-texto2" @click="editando = false">Cancelar</button>
          <button class="rounded-xl bg-rosa px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar' }}</button>
        </div>
      </form>
    </div>

    <div v-if="!productos.length" class="rounded-2xl border border-dashed border-borde bg-blanco p-10 text-center">
      <p class="text-texto2">Aún no hay productos en el catálogo.</p>
      <NuxtLink to="/panel/catalogo/nuevo" class="mt-3 inline-block font-semibold text-rosa">Sube el primero →</NuxtLink>
    </div>

    <div v-else class="grid gap-3 sm:grid-cols-2">
      <NuxtLink
        v-for="p in productos" :key="p.id" :to="`/panel/catalogo/${p.id}`"
        class="flex gap-3 rounded-2xl border border-borde bg-blanco p-3 transition hover:border-rosa"
      >
        <div class="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-crema">
          <FotoLiviana v-if="p.fotos[0]" bucket="catalogo" :path="p.fotos[0]" tamanos="80px" class="h-full w-full object-cover" />
          <div v-else class="flex h-full w-full items-center justify-center text-2xl">🧸</div>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <p class="truncate font-semibold text-texto">{{ p.titulo }}</p>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize" :class="BADGE[p.estado]">{{ p.estado }}</span>
          </div>
          <p class="mt-1 text-sm font-semibold text-rosa">{{ precioCatalogo(p) }}</p>
          <p v-if="p.categoria || p.destacado" class="mt-1 text-xs text-texto2">{{ [p.destacado ? '⭐ Destacado' : '', p.categoria].filter(Boolean).join(' · ') }}</p>
        </div>
      </NuxtLink>
    </div>
  </AdminShell>
</template>
