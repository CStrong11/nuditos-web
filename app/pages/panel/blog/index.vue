<script setup lang="ts">
// Panel del blog (admin.nuditoscol.com/panel/blog).
definePageMeta({ layout: false })
useHead({ title: 'Blog — Admin NuditosCol' })

const supabase = useSupabaseClient()
const { data, refresh } = await useAsyncData('admin-blog', async () => {
  const { data, error } = await supabase.from('blog').select('*').order('creado_en', { ascending: false })
  if (faltaTabla(error)) return { articulos: [] as FilaBlog[], falta: true }
  if (error) throw error
  return { articulos: (data ?? []) as FilaBlog[], falta: false }
})
const articulos = computed(() => data.value?.articulos ?? [])
const publicados = computed(() => articulos.value.filter(a => a.estado === 'publicado').length)
function detalle(a: FilaBlog) {
  if (a.estado === 'publicado') return `Publicado el ${fechaLarga(a.publicado_en!)}`
  const n = fotosPendientes(a.contenido).length + (a.portada ? 0 : 1)
  return n ? `Faltan fotos (${n})` : 'Listo para revisar'
}
onMounted(() => refresh())
</script>

<template>
  <AdminShell>
    <div class="mb-6 flex items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-texto">Blog</h1>
        <p class="mt-0.5 text-sm text-texto2">{{ publicados }} {{ publicados === 1 ? 'publicado' : 'publicados' }} · {{ articulos.length - publicados }} en borrador</p>
      </div>
      <NuxtLink to="/panel/blog/nuevo" class="shrink-0 rounded-2xl bg-rosa px-4 py-2.5 text-sm font-semibold text-white">+ Nuevo artículo</NuxtLink>
    </div>

    <p v-if="data?.falta" class="mb-4 rounded-2xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">
      Falta activar el blog en la base de datos: ejecuta <strong>supabase/blog.sql</strong> en Supabase.
    </p>

    <div v-if="!articulos.length" class="rounded-2xl border border-dashed border-borde bg-blanco p-10 text-center">
      <p class="text-texto2">Aún no hay artículos.</p>
      <NuxtLink to="/panel/blog/nuevo" class="mt-3 inline-block font-semibold text-rosa">Escribe el primero →</NuxtLink>
    </div>

    <div v-else class="space-y-3">
      <NuxtLink
        v-for="a in articulos" :key="a.id" :to="`/panel/blog/${a.id}`"
        class="flex gap-3 rounded-2xl border border-borde bg-blanco p-3 transition hover:border-rosa"
      >
        <div class="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-crema">
          <FotoLiviana v-if="a.portada" bucket="blog" :path="a.portada" tamanos="96px" class="h-full w-full object-cover" />
          <div v-else class="flex h-full w-full items-center justify-center text-2xl">📝</div>
        </div>
        <div class="min-w-0 flex-1">
          <p class="line-clamp-2 font-semibold text-texto">{{ a.titulo }}</p>
          <p class="mt-1 text-xs text-texto2">{{ detalle(a) }}</p>
        </div>
        <span class="h-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize" :class="a.estado === 'publicado' ? 'bg-verde-bg text-verde-text' : 'bg-crema text-texto2'">{{ a.estado }}</span>
      </NuxtLink>
    </div>
  </AdminShell>
</template>
