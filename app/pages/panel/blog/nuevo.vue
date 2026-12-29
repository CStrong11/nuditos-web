<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Nuevo artículo — Admin NuditosCol' })

const supabase = useSupabaseClient()
// Títulos que ya existen, para que la IA no los repita.
const { data: titulos } = await useAsyncData('admin-blog-titulos', async () => {
  const { data } = await supabase.from('blog').select('titulo')
  return ((data ?? []) as { titulo: string }[]).map(a => a.titulo)
}, { default: () => [] as string[] })

const form = ref<{ cargar: (b: Borrador) => void } | null>(null)
</script>

<template>
  <AdminShell>
    <div class="mx-auto max-w-2xl">
      <div class="mb-5">
        <NuxtLink to="/panel/blog" class="text-sm text-texto2 hover:text-rosa">← Volver</NuxtLink>
        <h1 class="mt-1 text-2xl font-bold text-texto">Nuevo artículo</h1>
      </div>
      <BlogIA :publicados="titulos" @cargar="form?.cargar($event)" />
      <BlogForm ref="form" />
    </div>
  </AdminShell>
</template>
