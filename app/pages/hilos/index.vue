<script setup lang="ts">
interface ResumenHilo {
  id: string
  nombre: string
  color: string | null
  marca: string | null
  cantidad: number
  unidad: string
  cantidad_inicial: number
  cantidad_minima: number | null
  etiquetas: string | null
  stock_bajo: boolean | null
  imagen_url: string | null
}

const supabase = useSupabaseClient()
const { tieneAcceso } = useSuscripcion()
const busqueda = ref('')
const tagsSeleccionados = ref<Set<string>>(new Set())

const { data: hilos, status, error, refresh } = await useAsyncData('resumen_hilos', async () => {
  const { data, error } = await supabase
    .from('resumen_hilos')
    .select('*')
    .order('nombre')
  if (error) throw error
  return (data ?? []) as ResumenHilo[]
})

const { data: etiquetas } = await useAsyncData('etiquetas', async () => {
  const { data } = await supabase.from('etiquetas').select('id, nombre').order('nombre')
  return (data ?? []) as { id: string, nombre: string }[]
})

// La vista resumen_hilos no expone los datos de ovillo; se traen aparte
// para mostrar el equivalente en ovillos de cada hilo.
const { data: datosOvillo } = await useAsyncData('hilos-ovillos', async () => {
  const { data } = await supabase.from('hilos').select('id, peso_por_ovillo, metros_por_ovillo')
  const mapa: Record<string, { peso: number | null, metros: number | null }> = {}
  for (const h of (data ?? []) as any[]) {
    mapa[h.id] = { peso: h.peso_por_ovillo, metros: h.metros_por_ovillo }
  }
  return mapa
})

function ovillosHilo(h: ResumenHilo): number | null {
  const d = datosOvillo.value?.[h.id]
  return d ? ovillosDe(h.cantidad, h.unidad, d.peso, d.metros) : null
}

// Stock bajo calculado en cliente (no depende del flag de la vista):
// hay mínimo definido > 0 y la cantidad es menor o igual.
function stockBajo(h: ResumenHilo): boolean {
  const min = Number(h.cantidad_minima)
  if (!min || Number.isNaN(min)) return !!h.stock_bajo
  return Number(h.cantidad) <= min
}

function toggleTag(id: string) {
  const s = new Set(tagsSeleccionados.value)
  s.has(id) ? s.delete(id) : s.add(id)
  tagsSeleccionados.value = s
}

const hilosFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const nombresSel = (etiquetas.value ?? [])
    .filter(t => tagsSeleccionados.value.has(t.id))
    .map(t => t.nombre)

  return (hilos.value ?? []).filter((h) => {
    const coincideBusqueda = !q
      || h.nombre.toLowerCase().includes(q)
      || h.marca?.toLowerCase().includes(q)

    const tagsHilo = h.etiquetas?.split(',').map(s => s.trim()) ?? []
    const coincideTags = !nombresSel.length || nombresSel.some(n => tagsHilo.includes(n))

    return coincideBusqueda && coincideTags
  })
})

// Lista o estante: se recuerda en este equipo.
const vista = useCookie<'lista' | 'estante'>('nd_vista_hilos', { default: () => 'lista', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
const enEstante = computed(() => hilosFiltrados.value.map((h) => {
  const ov = ovillosHilo(h), agotado = Number(h.cantidad) <= 0
  return {
    id: h.id, nombre: h.nombre, marca: h.marca, color: h.color, imagen: h.imagen_url,
    queda: agotado ? 'Se acabó' : ov != null ? formatoOvillos(ov) : `${cifra(h.cantidad)} ${h.unidad}`,
    agotado, bajo: agotado || stockBajo(h), lleno: h.cantidad_inicial ? h.cantidad / h.cantidad_inicial : 1,
  }
}))

const porAcabarse = computed(() => (hilos.value ?? []).filter(stockBajo).length)
const resumenLista = computed(() => {
  const n = hilos.value?.length ?? 0
  if (!n) return 'Tu inventario de hilos'
  return `${n} ${n === 1 ? 'hilo' : 'hilos'}${porAcabarse.value ? ` · ${porAcabarse.value} por acabarse` : ''}`
})
const filtrando = computed(() => !!busqueda.value.trim() || tagsSeleccionados.value.size > 0)
function limpiarFiltros() { busqueda.value = ''; tagsSeleccionados.value = new Set() }

function porcentaje(h: ResumenHilo): number {
  if (!h.cantidad_inicial) return 0
  return Math.max(0, Math.min(100, (h.cantidad / h.cantidad_inicial) * 100))
}
</script>

<template>
  <main>
    <CabeceraApp titulo="Mis hilos" :subtitulo="resumenLista" personaje="pinguino-rosa">
      <template #acciones>
        <NuxtLink :to="tieneAcceso ? '/hilos/nuevo' : '/plan'" class="flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-rosa px-4 font-bold text-sobre">
          Nuevo hilo
        </NuxtLink>
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-3xl px-4 pb-8 pt-2">
    <PestanasMateriales />

    <div class="mb-4 flex gap-2">
      <input
        v-model="busqueda"
        type="search"
        aria-label="Buscar por nombre o marca"
        placeholder="Buscar hilo o marca"
        class="min-w-0 flex-1 rounded-2xl border border-borde bg-blanco px-4 py-3 outline-none placeholder:text-texto2/80 focus:border-rosa"
      >
      <button
        v-if="hilos?.length" type="button" class="flex shrink-0 items-center gap-2 rounded-2xl border border-borde bg-blanco px-3.5 font-bold text-rosa"
        :aria-label="vista === 'estante' ? 'Ver como lista' : 'Ver como estante'" @click="vista = vista === 'estante' ? 'lista' : 'estante'"
      ><IconoApp :n="vista === 'estante' ? 'lista' : 'estante'" :z="22" /> {{ vista === 'estante' ? 'Lista' : 'Estante' }}</button>
    </div>

    <!-- Filtro por etiquetas -->
    <div v-if="etiquetas?.length" class="mb-6 flex gap-2 overflow-x-auto">
      <button
        v-for="tag in etiquetas" :key="tag.id"
        class="shrink-0 rounded-full border px-4 py-2 text-sm font-bold"
        :class="tagsSeleccionados.has(tag.id)
          ? 'border-rosa bg-rosa text-sobre'
          : 'border-borde bg-blanco text-texto'"
        @click="toggleTag(tag.id)"
      >
        {{ tag.nombre }}
      </button>
    </div>

    <CargandoApp v-if="status === 'pending'" />

    <VacioApp v-else-if="error" titulo="No pudimos cargar tus hilos" texto="Revisa tu conexión. Tus datos están guardados." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="refresh()">Intentar de nuevo</button>
    </VacioApp>

    <VacioApp v-else-if="!hilosFiltrados.length && filtrando" titulo="Ningún hilo coincide" texto="Prueba con otro nombre, marca o etiqueta." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa-pastel px-5 py-3 font-bold text-rosa" @click="limpiarFiltros">Ver todos</button>
    </VacioApp>

    <VacioApp v-else-if="!hilosFiltrados.length" titulo="Aquí van a vivir tus hilos" texto="Agrega el primero con su cantidad y su costo, y la app hace las cuentas." personaje="abejita">
      <NuxtLink :to="tieneAcceso ? '/hilos/nuevo' : '/plan'" class="inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Agregar mi primer hilo</NuxtLink>
    </VacioApp>

    <EstanteHilos v-else-if="vista === 'estante'" :hilos="enEstante" />

    <ul v-else class="space-y-3">
      <li v-for="hilo in hilosFiltrados" :key="hilo.id">
        <NuxtLink
          :to="`/hilos/${hilo.id}`"
          class="block tarjeta p-4 transition hover:border-rosa"
        >
          <div class="flex items-center gap-4">
            <div class="relative shrink-0">
              <img
                v-if="hilo.imagen_url"
                :src="hilo.imagen_url"
                :alt="hilo.nombre"
                class="h-12 w-12 rounded-xl object-cover"
              >
              <OvilloColor v-else :color="hilo.color" />
              <!-- Ícono de alerta cuando el stock está bajo el mínimo -->
              <span
                v-if="stockBajo(hilo)"
                class="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-blanco bg-poco-text text-[11px] font-bold text-sobre shadow"
                title="Se está acabando"
              >
                !
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">{{ hilo.nombre }}</p>
              <p class="text-sm" :class="stockBajo(hilo) ? 'font-medium text-poco-text' : 'text-texto2'">
                <span v-if="hilo.marca" class="block truncate">{{ hilo.marca }}</span>
                <b class="font-bold">{{ cifra(hilo.cantidad) }} {{ hilo.unidad }}</b><template v-if="ovillosHilo(hilo) != null"> · {{ formatoOvillos(ovillosHilo(hilo)!) }}</template>
              </p>
            </div>

            <span
              v-if="stockBajo(hilo)"
              class="hidden shrink-0 rounded-full bg-poco-bg px-2.5 py-1 text-xs font-bold text-poco-text sm:block"
            >
              Se está acabando
            </span>

            <!-- Acciones rápidas (abren el modal en el detalle) -->
            <div class="flex shrink-0 flex-col gap-1.5">
              <button
                class="rounded-xl bg-durazno-bg px-3.5 py-2 text-[13px] font-bold leading-none text-durazno-text"
                @click.prevent.stop="navigateTo(`/hilos/${hilo.id}?accion=usar`)"
              >
                Usar
              </button>
              <button
                class="rounded-xl bg-verde-bg px-3.5 py-2 text-[13px] font-bold leading-none text-verde-text"
                @click.prevent.stop="navigateTo(`/hilos/${hilo.id}?accion=reponer`)"
              >
                Reponer
              </button>
            </div>
          </div>

          <div class="mt-3 h-2 overflow-hidden rounded-full bg-crema">
            <div
              class="h-full rounded-full"
              :class="stockBajo(hilo) ? 'bg-poco-text' : 'bg-verde-text'"
              :style="{ width: `${porcentaje(hilo)}%` }"
            />
          </div>
        </NuxtLink>
      </li>
    </ul>
    </div>

  </main>
</template>
