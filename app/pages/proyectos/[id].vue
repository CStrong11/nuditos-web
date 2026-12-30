<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()
const proyectoID = route.params.id as string

type Pestana = 'movimientos' | 'porHilo' | 'insumos' | 'tiempo'
const elegida = ref<Pestana>('movimientos')

interface RegistroTiempo { id: string, minutos: number, nota: string | null, created_at: string }

const { data, status, refresh } = await useAsyncData(`proyecto-${proyectoID}`, async () => {
  const [proyectoRes, gastosRes, gastosInsumoRes, tiemposRes, perfilRes] = await Promise.all([
    supabase.from('proyectos').select('*').eq('id', proyectoID).single(),
    supabase
      .from('movimientos_hilo')
      .select(GASTO_SELECT)
      .eq('proyecto_id', proyectoID)
      .eq('tipo', 'uso')
      .order('created_at', { ascending: false }),
    supabase
      .from('movimientos_insumo')
      .select(GASTO_INSUMO_SELECT)
      .eq('proyecto_id', proyectoID)
      .eq('tipo', 'uso')
      .order('created_at', { ascending: false }),
    supabase.from('tiempos_proyecto').select('id, minutos, nota, created_at').eq('proyecto_id', proyectoID).order('created_at', { ascending: false }),
    supabase.from('perfiles').select('valor_hora').maybeSingle(),
  ])
  if (proyectoRes.error) throw proyectoRes.error
  return {
    proyecto: proyectoRes.data as any,
    gastos: (gastosRes.data ?? []) as unknown as GastoMovimiento[],
    gastosInsumo: (gastosInsumoRes.data ?? []) as unknown as GastoInsumo[],
    tiempos: (tiemposRes.data ?? []) as RegistroTiempo[],
    valorHora: Number((perfilRes.data as any)?.valor_hora ?? 0),
  }
})

const proyecto = computed(() => data.value?.proyecto)
const gastos = computed(() => data.value?.gastos ?? [])
const gastosInsumo = computed(() => data.value?.gastosInsumo ?? [])

const tiempos = computed(() => data.value?.tiempos ?? [])

// Solo las pestañas que tienen algo; si la elegida se queda vacía, pasa a la primera.
const pestanas = computed(() => [
  ...(gastos.value.length ? [{ id: 'movimientos', label: 'Movimientos' }, { id: 'porHilo', label: 'Por hilo' }] : []),
  ...(gastosInsumo.value.length ? [{ id: 'insumos', label: 'Insumos' }] : []),
  ...(tiempos.value.length ? [{ id: 'tiempo', label: 'Tiempo' }] : []),
] as { id: Pestana, label: string }[])
const tab = computed(() => pestanas.value.some(p => p.id === elegida.value) ? elegida.value : pestanas.value[0]?.id)

// --- Tiempo y mano de obra ---
const minutosTotales = computed(() =>
  tiempos.value.reduce((s, t) => s + Number(t.minutos), 0),
)
const valorHora = computed(() => data.value?.valorHora ?? 0)
const costoManoObra = computed(() => (minutosTotales.value / 60) * valorHora.value)

// --- Corregir o quitar un tiempo ---
const tiempoEditado = ref<RegistroTiempo | null>(null)
const minutosEditados = ref(0)
const tiempoABorrar = ref<RegistroTiempo | null>(null)
const procesandoTiempo = ref(false)
const errorTiempo = ref<string | null>(null)

function editarTiempo(t: RegistroTiempo) {
  errorTiempo.value = null
  minutosEditados.value = Number(t.minutos)
  tiempoEditado.value = t
}

async function cambiarTiempo(borrar: boolean) {
  const t = borrar ? tiempoABorrar.value : tiempoEditado.value
  if (!t || procesandoTiempo.value) return
  procesandoTiempo.value = true
  errorTiempo.value = null
  const tabla = supabase.from('tiempos_proyecto')
  const { data: hechas, error } = await (borrar ? tabla.delete() : tabla.update({ minutos: minutosEditados.value })).eq('id', t.id).select('id')
  procesandoTiempo.value = false
  // En solo lectura la base no da error: simplemente no cambia nada.
  if (error || !hechas?.length) {
    errorTiempo.value = error?.message ?? 'No se pudo cambiar. Revisa que tu plan esté activo.'
    return
  }
  tiempoABorrar.value = tiempoEditado.value = null
  await refresh()
}

// Por unidad: gramos y metros no se pueden sumar entre sí.
const consumo = computed(() => consumoPorUnidad(gastos.value))

const gastoHilos = computed(() =>
  gastos.value.reduce((sum, m) => sum + (costoEstimado(m) ?? 0), 0),
)
const gastoInsumos = computed(() =>
  gastosInsumo.value.reduce((sum, m) => sum + (costoEstimadoInsumo(m) ?? 0), 0),
)
const gastoTotal = computed(() => gastoHilos.value + gastoInsumos.value)

// Precio sugerido: materiales + mano de obra
const totalProyecto = computed(() => gastoTotal.value + costoManoObra.value)
const puedeCalcularManoObra = computed(() => minutosTotales.value > 0 && valorHora.value > 0)

const haySinCosto = computed(() =>
  gastos.value.some(m => costoEstimado(m) == null)
  || gastosInsumo.value.some(m => costoEstimadoInsumo(m) == null),
)

interface ResumenHiloGasto {
  id: string
  nombre: string
  color: string | null
  unidad: string
  cantidadTotal: number
  costoTotal: number
  usos: number
  tieneSinCosto: boolean
}

const gastosPorHilo = computed<ResumenHiloGasto[]>(() => {
  const grupos: Record<string, GastoMovimiento[]> = {}
  for (const m of gastos.value) (grupos[m.hilo_id] ??= []).push(m)
  return Object.entries(grupos)
    .map(([id, movs]) => ({
      id,
      nombre: movs[0]?.hilo?.nombre ?? 'Hilo',
      color: movs[0]?.hilo?.color ?? null,
      unidad: movs[0]?.hilo?.unidad ?? '',
      cantidadTotal: movs.reduce((s, m) => s + Math.abs(m.cantidad), 0),
      costoTotal: movs.reduce((s, m) => s + (costoEstimado(m) ?? 0), 0),
      usos: movs.length,
      tieneSinCosto: movs.some(m => costoEstimado(m) == null),
    }))
    .sort((a, b) => b.costoTotal - a.costoTotal)
})

const estadoLabel: Record<string, string> = {
  en_progreso: 'En progreso', pausado: 'Pausado', terminado: 'Terminado',
}

// --- Editar ---
const modalEditar = ref(false)
const edicion = reactive({ nombre: '', descripcion: '', estado: 'en_progreso' })
const guardando = ref(false)
const errorEdicion = ref<string | null>(null)

function abrirEditar() {
  edicion.nombre = proyecto.value.nombre
  edicion.descripcion = proyecto.value.descripcion ?? ''
  edicion.estado = proyecto.value.estado ?? 'en_progreso'
  errorEdicion.value = null
  modalEditar.value = true
}

async function guardarEdicion() {
  errorEdicion.value = null
  guardando.value = true
  const { error } = await supabase.from('proyectos').update({
    nombre: edicion.nombre,
    descripcion: edicion.descripcion || null,
    estado: edicion.estado,
  }).eq('id', proyectoID)
  guardando.value = false
  if (error) {
    errorEdicion.value = error.message
    return
  }
  modalEditar.value = false
  await refresh()
  await refreshNuxtData('proyectos')
}

// --- Eliminar ---
const modalEliminar = ref(false)
const eliminando = ref(false)
const errorEliminar = ref<string | null>(null)

async function eliminar() {
  errorEliminar.value = null
  eliminando.value = true
  const { error } = await supabase.from('proyectos').delete().eq('id', proyectoID)
  eliminando.value = false
  if (error) {
    errorEliminar.value = error.message
    return
  }
  modalEliminar.value = false
  await refreshNuxtData('proyectos')
  navigateTo('/proyectos')
}
</script>

<template>
  <main>
    <CabeceraApp :titulo="proyecto?.nombre ?? 'Proyecto'" :subtitulo="proyecto?.descripcion || undefined" color="crema" volver="/proyectos" volver-texto="Proyectos" angosta>
      <template #acciones>
        <MenuAcciones v-if="proyecto" @editar="abrirEditar" @eliminar="errorEliminar = null; modalEliminar = true" />
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">

    <CargandoApp v-if="status === 'pending'" />

    <template v-else-if="proyecto">
      <!-- Cabecera -->
      <section class="text-center">
        <img
          v-if="proyecto.imagen_url"
          :src="proyecto.imagen_url"
          class="mb-3 h-52 w-full rounded-[22px] object-cover"
          alt=""
        >
        <span
          class="inline-block rounded-full px-4 py-1.5 text-sm font-bold"
          :class="{
            'bg-verde-bg text-verde-text': proyecto.estado === 'terminado',
            'bg-durazno-bg text-durazno-text': proyecto.estado === 'pausado',
            'bg-rosa-pastel text-rosa': !proyecto.estado || proyecto.estado === 'en_progreso',
          }"
        >
          {{ estadoLabel[proyecto.estado ?? 'en_progreso'] }}
        </span>
      </section>

      <NuxtLink :to="`/registrar?proyecto=${proyectoID}`" class="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-rosa py-3.5 font-bold text-sobre">
        <IconoApp n="mas" :z="20" /> Registrar lo que usé
      </NuxtLink>

      <!-- Consumo -->
      <section v-if="gastos.length" class="mt-4 tarjeta p-5 text-center">
        <h3 class="font-bold">Consumo total</h3>
        <p class="cifra mt-1 text-4xl text-rosa">
          {{ consumo.map(c => `${cifra(c.total)} ${c.unidad}`).join(' · ') }}
        </p>
        <p class="mt-1 text-sm text-texto2">
          {{ gastosPorHilo.length }} {{ gastosPorHilo.length === 1 ? 'hilo usado' : 'hilos distintos usados' }}
        </p>
      </section>

      <!-- Gasto -->
      <section v-if="gastos.length || gastosInsumo.length" class="mt-4 tarjeta p-5 text-center">
        <h3 class="font-bold">Gasto total estimado</h3>
        <p class="cifra mt-1 text-4xl text-verde-text">{{ dinero(gastoTotal) }}</p>
        <p v-if="gastoHilos > 0 && gastoInsumos > 0" class="mt-1 text-xs text-texto2">
          Hilos {{ dinero(gastoHilos) }} · Insumos {{ dinero(gastoInsumos) }}
        </p>
        <p v-if="haySinCosto" class="mt-1 text-xs text-texto2">
          No incluye usos sin costo definido
        </p>
      </section>

      <!-- Tiempo y mano de obra -->
      <section v-if="minutosTotales > 0" class="mt-4 tarjeta p-5 text-center">
        <h3 class="font-bold">Tiempo invertido</h3>
        <p class="cifra mt-1 text-4xl text-rosa">{{ duracion(minutosTotales) }}</p>
        <p v-if="valorHora > 0" class="mt-1 text-sm text-texto2">
          Mano de obra: <span class="font-semibold text-verde-text">{{ dinero(costoManoObra) }}</span>
        </p>
        <NuxtLink v-else to="/perfil" class="mt-1 inline-block text-xs text-rosa underline">
          Define tu “Valor hora” en el perfil para calcular la mano de obra
        </NuxtLink>
      </section>

      <!-- Total del proyecto (materiales + mano de obra) -->
      <section
        v-if="puedeCalcularManoObra"
        class="mt-4 rounded-2xl border-2 border-rosa/40 bg-rosa-pastel/40 p-5 text-center"
      >
        <h3 class="font-bold">Total del proyecto</h3>
        <p class="cifra mt-1 text-4xl text-rosa">{{ dinero(totalProyecto) }}</p>
        <p class="mt-1 text-xs text-texto2">
          Materiales {{ dinero(gastoTotal) }} · Mano de obra {{ dinero(costoManoObra) }}
        </p>
      </section>

      <!-- Detalle de gastos -->
      <section v-if="pestanas.length" class="mt-6">
        <h3 class="mb-3 font-bold">Detalle</h3>

        <div class="mb-4 flex rounded-xl border border-borde bg-blanco p-1">
          <button
            v-for="p in pestanas" :key="p.id" :aria-pressed="tab === p.id"
            class="flex-auto rounded-lg px-1 py-2.5 text-[13px] font-bold sm:text-sm"
            :class="tab === p.id ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
            @click="elegida = p.id"
          >{{ p.label }}</button>
        </div>

        <!-- Insumos usados -->
        <ul v-if="tab === 'insumos'" class="space-y-2">
          <li
            v-for="mov in gastosInsumo" :key="mov.id"
            class="flex items-center gap-3 tarjeta p-3"
          >
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-celeste text-texto"><IconoApp n="insumos" :z="20" /></span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ mov.insumo?.nombre ?? 'Insumo' }}</p>
              <p class="text-xs text-texto2">
                <template v-if="mov.insumo?.tipo_uso === 'par'">
                  {{ formatoNum(Math.abs(mov.cantidad) / 2) }}
                  {{ Math.abs(mov.cantidad) / 2 === 1 ? 'par' : 'pares' }}
                  ({{ formatoNum(Math.abs(mov.cantidad)) }} u.)
                </template>
                <template v-else>
                  {{ formatoNum(Math.abs(mov.cantidad)) }}
                  {{ mov.insumo ? etiquetaBase(mov.insumo, Math.abs(mov.cantidad)) : 'unidades' }}
                </template>
              </p>
              <p v-if="mov.nota" class="text-xs text-texto2">{{ mov.nota }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p v-if="costoEstimadoInsumo(mov) != null" class="text-sm font-bold text-verde-text">
                {{ dinero(costoEstimadoInsumo(mov)!) }}
              </p>
              <p v-else class="text-xs text-texto2">sin costo</p>
              <time class="text-xs text-texto2">
                {{ new Date(mov.created_at).toLocaleDateString('es-CO') }}
              </time>
            </div>
          </li>
        </ul>

        <!-- Tiempo -->
        <ul v-else-if="tab === 'tiempo'" class="space-y-2">
          <li v-for="t in tiempos" :key="t.id" class="tarjeta flex items-center gap-3 p-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-verde-bg text-verde-text"><IconoApp n="reloj" :z="20" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold">{{ duracion(t.minutos) }}</p>
              <p v-if="t.nota" class="text-xs text-texto2">{{ t.nota }}</p>
              <time class="text-xs text-texto2">{{ new Date(t.created_at).toLocaleDateString('es-CO') }}</time>
            </div>
            <button class="flex h-10 w-10 items-center justify-center rounded-xl border border-borde bg-blanco text-texto2" aria-label="Editar tiempo" @click="editarTiempo(t)"><IconoApp n="editar" :z="18" /></button>
            <button class="flex h-10 w-10 items-center justify-center rounded-xl bg-poco-bg text-poco-text" aria-label="Eliminar tiempo" @click="errorTiempo = null; tiempoABorrar = t"><IconoApp n="basura" :z="18" /></button>
          </li>
        </ul>

        <ul v-else-if="tab === 'movimientos'" class="space-y-2">
          <li
            v-for="mov in gastos" :key="mov.id"
            class="flex items-center gap-3 tarjeta p-3"
          >
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-durazno-bg text-durazno-text"><IconoApp n="usar" :z="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ mov.hilo?.nombre ?? 'Hilo' }}</p>
              <p class="text-xs text-texto2">
                {{ cifra(Math.abs(mov.cantidad)) }} {{ mov.hilo?.unidad ?? '' }}
              </p>
              <p v-if="mov.nota" class="text-xs text-texto2">{{ mov.nota }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p v-if="costoEstimado(mov) != null" class="text-sm font-bold text-verde-text">
                {{ dinero(costoEstimado(mov)!) }}
              </p>
              <p v-else class="text-xs text-texto2">sin costo</p>
              <time class="text-xs text-texto2">
                {{ new Date(mov.created_at).toLocaleDateString('es-CO') }}
              </time>
            </div>
          </li>
        </ul>

        <ul v-else class="space-y-2">
          <li
            v-for="r in gastosPorHilo" :key="r.id"
            class="flex items-center gap-3 tarjeta p-3"
          >
            <OvilloColor :color="r.color" :z="38" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ r.nombre }}</p>
              <p class="text-xs text-texto2">
                {{ cifra(r.cantidadTotal) }} {{ r.unidad }} en {{ r.usos }} {{ r.usos === 1 ? 'uso' : 'usos' }}
              </p>
            </div>
            <div class="shrink-0 text-right">
              <p v-if="r.costoTotal > 0" class="text-sm font-bold text-verde-text">{{ dinero(r.costoTotal) }}</p>
              <p v-else class="text-xs text-texto2">sin costo</p>
              <p v-if="r.tieneSinCosto && r.costoTotal > 0" class="text-xs text-texto2">parcial</p>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <VacioApp v-else titulo="No encontramos este proyecto" texto="Puede que se haya eliminado o que falle la conexión." personaje="pinguino-gris">
      <NuxtLink to="/proyectos" class="inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Volver a la lista</NuxtLink>
    </VacioApp>
    </div>

    <!-- Modal editar -->
    <div
      v-if="modalEditar"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center"
      @click.self="modalEditar = false"
    >
      <div class="w-full max-w-md hoja rounded-t-3xl bg-crema p-6 sm:rounded-3xl">
        <h3 class="mb-4 text-center text-lg font-bold">Editar proyecto</h3>

        <input
          v-model="edicion.nombre"
          placeholder="Nombre"
          class="mb-3 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
        >
        <textarea
          v-model="edicion.descripcion"
          placeholder="Descripción"
          rows="2"
          class="mb-3 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
        />
        <div class="mb-4 flex gap-2">
          <button
            v-for="(label, id) in estadoLabel" :key="id"
            class="flex-1 rounded-xl border py-2 text-xs font-medium"
            :class="edicion.estado === id ? 'border-rosa bg-rosa-pastel text-rosa' : 'border-borde bg-blanco text-texto2'"
            @click="edicion.estado = id"
          >
            {{ label }}
          </button>
        </div>

        <p v-if="errorEdicion" class="mb-3 rounded-xl bg-poco-bg px-4 py-2 text-sm text-poco-text">
          {{ errorEdicion }}
        </p>

        <div class="flex gap-3">
          <button class="flex-1 rounded-2xl border border-borde bg-blanco py-3" @click="modalEditar = false">
            Cancelar
          </button>
          <button
            :disabled="!edicion.nombre || guardando"
            class="flex-1 rounded-2xl bg-rosa py-3 font-semibold text-sobre disabled:opacity-40"
            @click="guardarEdicion"
          >
            {{ guardando ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </div>
    </div>

    <HojaApp v-if="tiempoEditado" titulo="Editar tiempo" @cerrar="tiempoEditado = null">
      <EntradaTiempo v-model="minutosEditados" />
      <p v-if="errorTiempo" role="alert" class="mt-3 rounded-2xl bg-poco-bg px-4 py-3 text-sm text-poco-text">{{ errorTiempo }}</p>
      <button :disabled="minutosEditados <= 0 || procesandoTiempo" class="mt-4 w-full rounded-2xl bg-rosa py-3.5 font-bold text-sobre disabled:opacity-40" @click="cambiarTiempo(false)">{{ procesandoTiempo ? 'Guardando…' : 'Guardar' }}</button>
    </HojaApp>

    <ConfirmModal
      :abierto="!!tiempoABorrar"
      titulo="¿Eliminar este tiempo?"
      :mensaje="tiempoABorrar ? `Se quitan ${duracion(tiempoABorrar.minutos)} del proyecto.` : ''"
      :procesando="procesandoTiempo"
      :error="errorTiempo"
      @confirmar="cambiarTiempo(true)"
      @cancelar="tiempoABorrar = null"
    />

    <!-- Confirmación de eliminación -->
    <ConfirmModal
      :abierto="modalEliminar"
      titulo="¿Eliminar proyecto?"
      mensaje="Esta acción no se puede deshacer."
      :procesando="eliminando"
      :error="errorEliminar"
      @confirmar="eliminar"
      @cancelar="modalEliminar = false"
    />
  </main>
</template>
