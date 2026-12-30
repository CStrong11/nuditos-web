<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()
const insumoID = route.params.id as string

const { data: insumo, status } = await useAsyncData(`insumo-editar-${insumoID}`, async () => {
  const { data, error } = await supabase.from('insumos').select('*').eq('id', insumoID).single()
  if (error) throw error
  return data as any
})
</script>

<template>
  <main>
    <CabeceraApp titulo="Editar insumo" color="celeste" :volver="`/insumos/${insumoID}`" angosta />
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">
    <CargandoApp v-if="status === 'pending'" />
    <InsumoForm v-else-if="insumo" :insumo="insumo" />
    </div>

  </main>
</template>
