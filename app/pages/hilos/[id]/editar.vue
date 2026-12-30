<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()
const hiloID = route.params.id as string

const { data: hilo, status } = await useAsyncData(`hilo-editar-${hiloID}`, async () => {
  const { data, error } = await supabase.from('hilos').select('*').eq('id', hiloID).single()
  if (error) throw error
  return data as any
})
</script>

<template>
  <main>
    <CabeceraApp titulo="Editar hilo" color="acento" :volver="`/hilos/${hiloID}`" angosta />
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">
    <CargandoApp v-if="status === 'pending'" />
    <HiloForm v-else-if="hilo" :hilo="hilo" />
    </div>

  </main>
</template>
