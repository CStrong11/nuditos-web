<script setup lang="ts">
// Panel de opiniones (admin.nuditoscol.com/panel/opiniones). Se pueden ocultar
// por un motivo concreto, pero no editar: la base de datos tampoco lo permite.
definePageMeta({ layout: false })
useHead({ title: 'Opiniones — Admin NuditosCol' })

interface FilaOpinion extends Opinion { visible: boolean; motivo_oculta: string | null; patron: { titulo: string } | null }
const MOTIVOS: Record<string, string> = { spam: 'Es spam o publicidad', insultos: 'Tiene insultos', datos: 'Muestra datos personales' }

const supabase = useSupabaseClient()
const { data, refresh } = await useAsyncData('admin-opiniones', async () => {
  const { data, error } = await supabase
    .from('opiniones_patron')
    .select('id, nombre, estrellas, comentario, visible, motivo_oculta, creado_en, patron:patron_id(titulo)')
    .order('creado_en', { ascending: false })
  if (faltaTabla(error)) return { opiniones: [] as FilaOpinion[], falta: true }
  if (error) throw error
  return { opiniones: (data ?? []) as unknown as FilaOpinion[], falta: false }
})
const opiniones = computed(() => data.value?.opiniones ?? [])
const visibles = computed(() => opiniones.value.filter(o => o.visible))

const ocultando = ref<string | null>(null)
const error = ref('')
async function cambiar(o: FilaOpinion, motivo: string | null) {
  error.value = ''
  // `select` confirma que la fila cambió: sin permiso, Supabase no da error.
  const { data: filas, error: e } = await supabase.from('opiniones_patron')
    .update({ visible: !motivo, motivo_oculta: motivo } as never).eq('id', o.id).select('id')
  if (e || !filas?.length) { error.value = 'No se pudo guardar el cambio. Intenta de nuevo.'; return }
  ocultando.value = null
  await refresh()
}
onMounted(() => refresh())
</script>

<template>
  <AdminShell>
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-texto">Opiniones</h1>
      <p class="mt-0.5 text-sm text-texto2">
        <template v-if="visibles.length">{{ visibles.length }} {{ visibles.length === 1 ? 'publicada' : 'publicadas' }} · promedio {{ promedio(visibles).toLocaleString('es-CO') }} de 5</template>
        <template v-else>A los 7 días de descargar un patrón, le llega un correo a la persona para que opine.</template>
      </p>
    </div>

    <p v-if="data?.falta" class="mb-4 rounded-2xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">
      Falta activar las opiniones en la base de datos: ejecuta <strong>supabase/opiniones.sql</strong> en Supabase.
    </p>
    <p v-if="error" role="alert" class="mb-4 rounded-2xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">{{ error }}</p>

    <div v-if="!opiniones.length" class="rounded-2xl border border-dashed border-borde bg-blanco p-10 text-center text-texto2">Aún no hay opiniones.</div>

    <div v-else class="space-y-3">
      <article v-for="o in opiniones" :key="o.id" class="rounded-2xl border border-borde bg-blanco p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <Estrellas :valor="o.estrellas" />
            <p class="mt-1 text-sm font-semibold text-texto">{{ o.patron?.titulo }}</p>
          </div>
          <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="o.visible ? 'bg-verde-bg text-verde-text' : 'bg-crema text-texto2'">{{ o.visible ? 'Publicada' : 'Oculta' }}</span>
        </div>
        <p v-if="o.comentario" class="mt-2 whitespace-pre-line break-words text-sm text-texto">{{ o.comentario }}</p>
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-texto2">
          <span class="break-words">{{ o.nombre }} · {{ fechaLarga(o.creado_en) }}<template v-if="o.motivo_oculta"> · {{ MOTIVOS[o.motivo_oculta] }}</template></span>
          <button v-if="!o.visible" class="font-semibold text-rosa" @click="cambiar(o, null)">Volver a mostrar</button>
          <button v-else-if="ocultando !== o.id" class="font-semibold text-texto2 hover:text-rosa" @click="ocultando = o.id">Ocultar</button>
        </div>
        <div v-if="ocultando === o.id && o.visible" class="mt-3 rounded-xl bg-crema p-3">
          <p class="text-sm text-texto2">¿Por qué la ocultas? Una crítica mala pero respetuosa debe quedarse: Google puede sancionar si solo se muestran las buenas.</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button v-for="(texto, m) in MOTIVOS" :key="m" class="rounded-xl border border-borde bg-blanco px-3 py-1.5 text-sm font-medium text-texto hover:border-rosa" @click="cambiar(o, String(m))">{{ texto }}</button>
            <button class="px-3 py-1.5 text-sm font-medium text-texto2" @click="ocultando = null">Cancelar</button>
          </div>
        </div>
      </article>
    </div>
  </AdminShell>
</template>
