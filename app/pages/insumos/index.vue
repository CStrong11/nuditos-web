<script setup lang="ts">
const supabase = useSupabaseClient()
const { tieneAcceso } = useSuscripcion()
const busqueda = ref('')

// Al visitar la sección, la novedad deja de anunciarse
const { marcarVista } = useNovedadInsumos()
onMounted(marcarVista)

const { data: insumos, status, error, refresh } = await useAsyncData('insumos', async () => {
  const { data, error } = await supabase.from('insumos').select('*').order('nombre')
  if (error) throw error
  return (data ?? []) as any[]
})

const filtrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return insumos.value ?? []
  return (insumos.value ?? []).filter(i =>
    i.nombre.toLowerCase().includes(q) || i.marca?.toLowerCase().includes(q),
  )
})

function stockBajo(i: any): boolean {
  const min = Number(i.cantidad_minima)
  if (!min || Number.isNaN(min)) return false
  return Number(i.cantidad_actual) <= min
}

const resumenLista = computed(() => {
  const n = insumos.value?.length ?? 0
  if (!n) return 'Ojitos, relleno, etiquetas…'
  const pocos = (insumos.value ?? []).filter(stockBajo).length
  return `${n} ${n === 1 ? 'insumo' : 'insumos'}${pocos ? ` · ${pocos} por acabarse` : ''}`
})

function porcentaje(i: any): number {
  const ini = Number(i.cantidad_inicial)
  if (!ini) return 0
  return Math.max(0, Math.min(100, (Number(i.cantidad_actual) / ini) * 100))
}

/// Resumen corto: "12 pares · 24 unidades", "250 g" o "30 unidades"
function resumenCantidad(i: any): string {
  const c = Number(i.cantidad_actual)
  if (esMedible(i.tipo_uso)) return `${formatoNum(c)} ${etiquetaBase(i)}`
  const partes: string[] = []
  if (i.tipo_uso === 'par') partes.push(`${formatoNum(c / 2)} ${c / 2 === 1 ? 'par' : 'pares'}`)
  partes.push(`${formatoNum(c)} ${c === 1 ? 'unidad' : 'unidades'}`)
  return partes.join(' · ')
}
</script>

<template>
  <main>
    <CabeceraApp titulo="Mis insumos" :subtitulo="resumenLista" color="celeste" personaje="pinguino-azul">
      <template #acciones>
        <NuxtLink :to="tieneAcceso ? '/insumos/nuevo' : '/plan'" class="flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-rosa px-4 font-bold text-sobre">
          Nuevo insumo
        </NuxtLink>
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-3xl px-4 pb-8 pt-2">
    <PestanasMateriales />

    <input
      v-model="busqueda"
      type="search"
      placeholder="Buscar por nombre o marca…"
      class="mb-6 w-full rounded-2xl border border-borde bg-blanco px-4 py-3 outline-none placeholder:text-texto2/80 focus:border-rosa"
    >

    <CargandoApp v-if="status === 'pending'" />

    <VacioApp v-else-if="error" titulo="No pudimos cargar tus insumos" texto="Revisa tu conexión. Tus datos están guardados." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="refresh()">Intentar de nuevo</button>
    </VacioApp>

    <VacioApp v-else-if="!filtrados.length && busqueda.trim()" titulo="Ningún insumo coincide" texto="Prueba con otro nombre o marca." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa-pastel px-5 py-3 font-bold text-rosa" @click="busqueda = ''">Ver todos</button>
    </VacioApp>

    <VacioApp v-else-if="!filtrados.length" titulo="Guarda aquí tus insumos" texto="Ojitos de seguridad, relleno, etiquetas, cajitas…" personaje="pinguino-azul">
      <NuxtLink :to="tieneAcceso ? '/insumos/nuevo' : '/plan'" class="inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Agregar mi primer insumo</NuxtLink>
    </VacioApp>

    <ul v-else class="space-y-3">
      <li v-for="insumo in filtrados" :key="insumo.id">
        <NuxtLink
          :to="`/insumos/${insumo.id}`"
          class="block tarjeta p-4 transition hover:border-rosa"
        >
          <div class="flex items-center gap-4">
            <div class="relative shrink-0">
              <img
                v-if="insumo.imagen_url"
                :src="insumo.imagen_url"
                :alt="insumo.nombre"
                class="h-12 w-12 rounded-xl object-cover"
              >
              <div
                v-else
                class="flex h-12 w-12 items-center justify-center rounded-2xl bg-celeste text-texto"
                :style="estiloColor(insumo.color)"
              >
                <IconoApp n="insumos" :z="26" />
              </div>
              <span
                v-if="stockBajo(insumo)"
                class="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-blanco bg-poco-text text-[11px] font-bold text-sobre shadow"
                title="Se está acabando"
              >
                !
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">{{ insumo.nombre }}</p>
              <p class="text-sm" :class="stockBajo(insumo) ? 'font-medium text-poco-text' : 'text-texto2'">
                <span v-if="insumo.marca" class="block truncate">{{ insumo.marca }}</span>
                <b class="font-bold">{{ resumenCantidad(insumo) }}</b>
              </p>
            </div>

            <span
              v-if="stockBajo(insumo)"
              class="hidden shrink-0 rounded-full bg-poco-bg px-2.5 py-1 text-xs font-bold text-poco-text sm:block"
            >
              Se está acabando
            </span>

            <div class="flex shrink-0 flex-col gap-1.5">
              <button
                class="rounded-xl bg-durazno-bg px-3.5 py-2 text-[13px] font-bold leading-none text-durazno-text"
                @click.prevent.stop="navigateTo(`/insumos/${insumo.id}?accion=usar`)"
              >
                Usar
              </button>
              <button
                class="rounded-xl bg-verde-bg px-3.5 py-2 text-[13px] font-bold leading-none text-verde-text"
                @click.prevent.stop="navigateTo(`/insumos/${insumo.id}?accion=reponer`)"
              >
                Reponer
              </button>
            </div>
          </div>

          <div class="mt-3 h-2 overflow-hidden rounded-full bg-crema">
            <div
              class="h-full rounded-full"
              :class="stockBajo(insumo) ? 'bg-poco-text' : 'bg-verde-text'"
              :style="{ width: `${porcentaje(insumo)}%` }"
            />
          </div>
        </NuxtLink>
      </li>
    </ul>
    </div>

  </main>
</template>
