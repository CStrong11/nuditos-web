<script setup lang="ts">
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const { tieneAcceso } = useSuscripcion()

function nuevoProyecto() {
  if (!tieneAcceso.value) { navigateTo('/plan'); return }
  modalCrear.value = true
}

const filtro = ref<string | null>(null)
const filtros = [
  { id: null, label: 'Todos' },
  { id: 'en_progreso', label: 'En progreso' },
  { id: 'pausado', label: 'Pausados' },
  { id: 'terminado', label: 'Terminados' },
]

const { data, status, error: errorCarga, refresh } = await useAsyncData('proyectos', async () => {
  const [proyectosRes, gastosRes, gastosInsumoRes] = await Promise.all([
    supabase.from('proyectos').select('*').order('nombre'),
    supabase.from('movimientos_hilo').select(GASTO_SELECT).eq('tipo', 'uso').not('proyecto_id', 'is', null),
    supabase.from('movimientos_insumo').select(GASTO_INSUMO_SELECT).eq('tipo', 'uso').not('proyecto_id', 'is', null),
  ])
  if (proyectosRes.error) throw proyectosRes.error

  // El consumo se suma por unidad: gramos y metros no se pueden mezclar.
  const movsPorProyecto: Record<string, GastoMovimiento[]> = {}
  const gastoPorProyecto: Record<string, number> = {}
  for (const mov of (gastosRes.data ?? []) as unknown as GastoMovimiento[]) {
    if (mov.proyecto_id) (movsPorProyecto[mov.proyecto_id] ??= []).push(mov)
    const costo = costoEstimado(mov)
    if (costo != null && mov.proyecto_id) {
      gastoPorProyecto[mov.proyecto_id] = (gastoPorProyecto[mov.proyecto_id] ?? 0) + costo
    }
  }
  // Los insumos suman al mismo gasto del proyecto
  for (const mov of (gastosInsumoRes.data ?? []) as unknown as GastoInsumo[]) {
    const costo = costoEstimadoInsumo(mov)
    if (costo != null && mov.proyecto_id) {
      gastoPorProyecto[mov.proyecto_id] = (gastoPorProyecto[mov.proyecto_id] ?? 0) + costo
    }
  }

  return {
    proyectos: (proyectosRes.data ?? []) as any[],
    consumo: Object.fromEntries(Object.entries(movsPorProyecto).map(([id, m]) => [id, {
      total: consumoPorUnidad(m).map(c => `${cifra(c.total)} ${c.unidad}`).join(' · '),
      hilos: new Set(m.map(x => x.hilo_id)).size,
    }])) as Record<string, { total: string, hilos: number }>,
    gastoPorProyecto,
  }
})

const proyectosFiltrados = computed(() => {
  const lista = data.value?.proyectos ?? []
  if (!filtro.value) return lista
  return lista.filter(p => (p.estado ?? 'en_progreso') === filtro.value)
})

const resumenLista = computed(() => {
  const lista = data.value?.proyectos ?? []
  if (!lista.length) return 'Lo que estás tejiendo'
  const vivos = lista.filter(p => (p.estado ?? 'en_progreso') === 'en_progreso').length
  return `${lista.length} ${lista.length === 1 ? 'proyecto' : 'proyectos'}${vivos ? ` · ${vivos} en progreso` : ''}`
})

const estadoLabel: Record<string, string> = {
  en_progreso: 'En progreso', pausado: 'Pausado', terminado: 'Terminado',
}

// --- Crear proyecto ---
const modalCrear = ref(false)
const nuevo = reactive({ nombre: '', descripcion: '', estado: 'en_progreso' })
const guardando = ref(false)
const error = ref<string | null>(null)

async function crearProyecto() {
  error.value = null
  guardando.value = true
  try {
    const { error: e } = await supabase.from('proyectos').insert({
      user_id: userID(user.value),
      nombre: nuevo.nombre,
      descripcion: nuevo.descripcion || null,
      estado: nuevo.estado,
    })
    if (e) throw e
    modalCrear.value = false
    nuevo.nombre = ''
    nuevo.descripcion = ''
    nuevo.estado = 'en_progreso'
    await refresh()
  } catch (e: any) {
    error.value = e.message
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <main>
    <CabeceraApp titulo="Proyectos" :subtitulo="resumenLista" color="crema" personaje="abejita">
      <template #acciones>
        <button class="flex h-11 shrink-0 items-center gap-1 rounded-full bg-rosa pl-3 pr-4 font-bold text-sobre" @click="nuevoProyecto">
          <IconoApp n="mas" :z="20" /> Nuevo
        </button>
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-3xl px-4 pb-8 pt-2">

    <!-- Filtros -->
    <div class="mb-6 flex gap-2 overflow-x-auto">
      <button
        v-for="f in filtros" :key="f.label"
        class="shrink-0 rounded-full border px-4 py-2 text-sm font-bold"
        :class="filtro === f.id ? 'border-rosa bg-rosa text-sobre' : 'border-borde bg-blanco text-texto'"
        @click="filtro = f.id"
      >
        {{ f.label }}
      </button>
    </div>

    <CargandoApp v-if="status === 'pending'" />

    <VacioApp v-else-if="errorCarga" titulo="No pudimos cargar tus proyectos" texto="Revisa tu conexión. Tus datos están guardados." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="refresh()">Intentar de nuevo</button>
    </VacioApp>

    <VacioApp v-else-if="!proyectosFiltrados.length && data?.proyectos.length" titulo="Nada por aquí" texto="No tienes proyectos en este estado." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa-pastel px-5 py-3 font-bold text-rosa" @click="filtro = null">Ver todos</button>
    </VacioApp>

    <VacioApp v-else-if="!proyectosFiltrados.length" titulo="¿Qué vas a tejer?" texto="Crea un proyecto y la app te dice cuánto te cuesta hacerlo." personaje="abejita">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="nuevoProyecto">Crear mi primer proyecto</button>
    </VacioApp>

    <ul v-else class="space-y-3">
      <li v-for="p in proyectosFiltrados" :key="p.id">
        <NuxtLink
          :to="`/proyectos/${p.id}`"
          class="block tarjeta p-4 transition hover:border-rosa"
        >
          <div class="flex items-start gap-4">
            <div class="min-w-0 flex-1">
              <p class="font-semibold">{{ p.nombre }}</p>
              <p v-if="p.descripcion" class="truncate text-sm text-texto2">{{ p.descripcion }}</p>
              <span
                class="mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold"
                :class="{
                  'bg-verde-bg text-verde-text': p.estado === 'terminado',
                  'bg-durazno-bg text-durazno-text': p.estado === 'pausado',
                  'bg-rosa-pastel text-rosa': !p.estado || p.estado === 'en_progreso',
                }"
              >
                {{ estadoLabel[p.estado ?? 'en_progreso'] }}
              </span>
            </div>

            <img
              v-if="p.imagen_url"
              :src="p.imagen_url"
              class="h-16 w-16 rounded-xl object-cover"
              alt=""
            >
          </div>

          <div class="mt-3 flex gap-6 text-sm">
            <div v-if="data?.consumo[p.id]">
              <p class="font-bold">{{ data.consumo[p.id]!.total }}</p>
              <p class="text-xs text-texto2">de hilo</p>
            </div>
            <div v-if="data?.consumo[p.id]">
              <p class="font-bold">{{ data.consumo[p.id]!.hilos }}</p>
              <p class="text-xs text-texto2">{{ data.consumo[p.id]!.hilos === 1 ? 'hilo usado' : 'hilos usados' }}</p>
            </div>
            <div v-if="data?.gastoPorProyecto[p.id]">
              <p class="font-bold text-verde-text">{{ dinero(data.gastoPorProyecto[p.id]) }}</p>
              <p class="text-xs text-texto2">gastado</p>
            </div>
          </div>
        </NuxtLink>
      </li>
    </ul>
    </div>

    <!-- Modal crear -->
    <div
      v-if="modalCrear"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center"
      @click.self="modalCrear = false"
    >
      <div class="w-full max-w-md hoja rounded-t-3xl bg-crema p-6 sm:rounded-3xl">
        <h3 class="mb-4 text-center text-lg font-bold">Nuevo proyecto</h3>

        <input
          v-model="nuevo.nombre"
          placeholder="Nombre"
          class="mb-3 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
        >
        <textarea
          v-model="nuevo.descripcion"
          placeholder="Descripción"
          rows="2"
          class="mb-3 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
        />
        <div class="mb-4 flex gap-2">
          <button
            v-for="(label, id) in estadoLabel" :key="id"
            class="flex-1 rounded-xl border py-2 text-xs font-medium"
            :class="nuevo.estado === id ? 'border-rosa bg-rosa-pastel text-rosa' : 'border-borde bg-blanco text-texto2'"
            @click="nuevo.estado = id"
          >
            {{ label }}
          </button>
        </div>

        <p v-if="error" class="mb-3 rounded-xl bg-rosa-pastel px-4 py-2 text-sm text-rosa">{{ error }}</p>

        <div class="flex gap-3">
          <button class="flex-1 rounded-2xl border border-borde bg-blanco py-3" @click="modalCrear = false">
            Cancelar
          </button>
          <button
            :disabled="!nuevo.nombre || guardando"
            class="flex-1 rounded-2xl bg-rosa py-3 font-semibold text-sobre disabled:opacity-40"
            @click="crearProyecto"
          >
            {{ guardando ? 'Creando…' : 'Crear' }}
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
