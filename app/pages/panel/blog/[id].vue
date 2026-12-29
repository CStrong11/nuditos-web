<script setup lang="ts">
definePageMeta({ layout: false })

const supabase = useSupabaseClient()
const id = useRoute().params.id as string

const { data: articulo } = await useAsyncData(`admin-blog-${id}`, async () => {
  const { data, error } = await supabase.from('blog').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as FilaBlog | null
})
useHead({ title: () => `${articulo.value?.titulo ?? 'Artículo'} — Admin NuditosCol` })

const confirmar = ref(false)
const borrando = ref(false)
const errorBorrar = ref<string | null>(null)

async function eliminar() {
  errorBorrar.value = null
  borrando.value = true
  const { data, error } = await supabase.from('blog').delete().eq('id', id).select('id')
  if (error || !data?.length) {
    errorBorrar.value = 'No se pudo eliminar. Revisa tu conexión e intenta de nuevo.'
    borrando.value = false
    return
  }
  const { data: fotos } = await supabase.storage.from('blog').list(id)
  if (fotos?.length) await supabase.storage.from('blog').remove(fotos.map(f => `${id}/${f.name}`))
  await navigateTo('/panel/blog')
}
</script>

<template>
  <AdminShell>
    <div class="mx-auto max-w-2xl">
      <div class="mb-5">
        <NuxtLink to="/panel/blog" class="text-sm text-texto2 hover:text-rosa">← Volver</NuxtLink>
        <h1 class="mt-1 text-2xl font-bold text-texto">Editar artículo</h1>
      </div>

      <div v-if="!articulo" class="rounded-2xl border border-borde bg-blanco p-8 text-center text-texto2">
        No se encontró el artículo.
      </div>

      <template v-else>
        <BlogForm :articulo="articulo" />

        <div class="mt-8 rounded-2xl border border-borde bg-blanco p-4">
          <p class="font-semibold text-texto">Eliminar artículo</p>
          <p class="mt-1 text-xs text-texto2">Se borra con sus fotos y no se puede recuperar. Para quitarlo de la página por un tiempo, mejor pásalo a borrador.</p>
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
