<script setup lang="ts">
definePageMeta({ layout: false })

const supabase = useSupabaseClient()
const id = useRoute().params.id as string

const { data: producto } = await useAsyncData(`admin-catalogo-${id}`, async () => {
  const { data, error } = await supabase.from('catalogo').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as FilaCatalogo | null
})

useHead({ title: () => `${producto.value?.titulo ?? 'Producto'} — Admin NuditosCol` })

const confirmar = ref(false)
const borrando = ref(false)
const errorBorrar = ref<string | null>(null)

async function eliminar() {
  errorBorrar.value = null
  borrando.value = true
  const { error } = await supabase.from('catalogo').delete().eq('id', id)
  if (error) {
    errorBorrar.value = 'No se pudo eliminar. Revisa tu conexión e intenta de nuevo.'
    borrando.value = false
    return
  }
  if (producto.value?.fotos.length) await supabase.storage.from('catalogo').remove(producto.value.fotos)
  await navigateTo('/panel/catalogo')
}
</script>

<template>
  <AdminShell>
    <div class="mx-auto max-w-xl">
      <div class="mb-5">
        <NuxtLink to="/panel/catalogo" class="text-sm text-texto2 hover:text-rosa">← Volver</NuxtLink>
        <h1 class="mt-1 text-2xl font-bold text-texto">Editar producto</h1>
      </div>

      <div v-if="!producto" class="rounded-2xl border border-borde bg-blanco p-8 text-center text-texto2">
        No se encontró el producto.
      </div>

      <template v-else>
        <CatalogoForm :producto="producto" />

        <div class="mt-8 rounded-2xl border border-borde bg-blanco p-4">
          <p class="font-semibold text-texto">Eliminar producto</p>
          <p class="mt-1 text-xs text-texto2">Se borra con sus fotos y no se puede recuperar. Para ocultarlo por un tiempo, mejor archívalo.</p>
          <p v-if="errorBorrar" class="mt-2 rounded-xl bg-rosa-pastel px-3 py-2 text-sm text-rosa">{{ errorBorrar }}</p>
          <button v-if="!confirmar" class="mt-3 rounded-xl border border-rosa px-4 py-2 text-sm font-semibold text-rosa" @click="confirmar = true">
            Eliminar
          </button>
          <div v-else class="mt-3 flex gap-2">
            <button class="rounded-xl border border-borde px-4 py-2 text-sm font-medium text-texto2" @click="confirmar = false">Cancelar</button>
            <button class="rounded-xl bg-rosa px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" :disabled="borrando" @click="eliminar">
              {{ borrando ? 'Eliminando…' : 'Sí, eliminar' }}
            </button>
          </div>
        </div>
      </template>
    </div>
  </AdminShell>
</template>
