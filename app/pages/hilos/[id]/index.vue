<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const hiloID = route.params.id as string

const { data, status, refresh } = await useAsyncData(`hilo-${hiloID}`, async () => {
  const [hiloRes, movsRes, resumenRes] = await Promise.all([
    supabase.from('hilos').select('*').eq('id', hiloID).single(),
    supabase
      .from('movimientos_hilo')
      .select('*, proyecto:proyecto_id(nombre), tiempo:tiempos_proyecto(minutos)')
      .eq('hilo_id', hiloID)
      .order('created_at', { ascending: false }),
    // La cantidad_inicial solo la expone la vista resumen_hilos (como en iOS).
    supabase.from('resumen_hilos').select('cantidad_inicial').eq('id', hiloID).maybeSingle(),
  ])
  if (hiloRes.error) throw hiloRes.error
  return {
    hilo: hiloRes.data as any,
    movimientos: (movsRes.data ?? []) as any[],
    cantidadInicial: (resumenRes.data as any)?.cantidad_inicial ?? null,
  }
})

const hilo = computed(() => data.value?.hilo)
const movimientos = computed(() => data.value?.movimientos ?? [])
const cantidadInicial = computed(() => data.value?.cantidadInicial)

const porcentaje = computed(() => {
  if (!cantidadInicial.value || !hilo.value) return null
  return Math.max(0, Math.min(100, (hilo.value.cantidad_actual / cantidadInicial.value) * 100))
})

// Stock bajo: comparación numérica explícita (los numeric de Postgres pueden
// llegar como string). Se marca cuando hay un mínimo definido > 0.
const stockBajo = computed(() => {
  const h = hilo.value
  if (!h) return false
  const min = Number(h.cantidad_minima)
  if (!min || Number.isNaN(min)) return false
  return Number(h.cantidad_actual) <= min
})

// --- Usar / Reponer ---
const modal = ref<'usar' | 'reponer' | null>(null)
const cantidad = ref(1)
const nota = ref('')
const proyectoID = ref('')
const procesando = ref(false)
const error = ref<string | null>(null)

// Tiempo dedicado (solo al usar con un proyecto seleccionado)
const anadirTiempo = ref(false)
const tiempoUnidad = ref<'min' | 'horas'>('min')
const tiempoValor = ref<number>(0)

const tiempoMinutos = computed(() => {
  if (!anadirTiempo.value || !tiempoValor.value || tiempoValor.value <= 0) return 0
  return tiempoUnidad.value === 'horas' ? tiempoValor.value * 60 : tiempoValor.value
})

// Modo de unidad al usar: la propia del hilo, la alterna (g↔m) u ovillos
// completos — mismas reglas de conversión que la app iOS.
type ModoUso = 'unidad' | 'alterna' | 'ovillo'
const modo = ref<ModoUso>('unidad')

const modosDisponibles = computed<ModoUso[]>(() => {
  const h = hilo.value
  if (!h) return ['unidad']
  const modos: ModoUso[] = ['unidad']
  const esGM = h.unidad === 'g' || h.unidad === 'm'
  if (esGM && h.peso_por_ovillo > 0 && h.metros_por_ovillo > 0) modos.push('alterna')
  if ((h.unidad === 'g' && h.peso_por_ovillo > 0) || (h.unidad === 'm' && h.metros_por_ovillo > 0)) {
    modos.push('ovillo')
  }
  return modos
})

function etiquetaModo(m: ModoUso): string {
  const h = hilo.value
  if (m === 'unidad') return h?.unidad || 'unidad'
  if (m === 'alterna') return h?.unidad === 'g' ? 'm' : 'g'
  return 'ovillos'
}

const cantidadConvertida = computed(() => {
  const h = hilo.value
  if (!h || modo.value === 'unidad') return cantidad.value
  if (modo.value === 'alterna') {
    if (!h.peso_por_ovillo || !h.metros_por_ovillo) return cantidad.value
    return h.unidad === 'g'
      ? cantidad.value * (h.peso_por_ovillo / h.metros_por_ovillo)
      : cantidad.value * (h.metros_por_ovillo / h.peso_por_ovillo)
  }
  return h.unidad === 'g' ? cantidad.value * h.peso_por_ovillo : cantidad.value * h.metros_por_ovillo
})

const stockInsuficiente = computed(() =>
  modal.value === 'usar' && !!hilo.value && cantidadConvertida.value > hilo.value.cantidad_actual,
)

watch(modo, (m) => {
  // "1 ovillo completo" como punto de partida natural.
  if (m === 'ovillo') cantidad.value = 1
})

const { data: proyectos } = await useAsyncData('proyectos-select', async () => {
  const { data: d } = await supabase.from('proyectos').select('id, nombre').order('nombre')
  return (d ?? []) as any[]
})

function abrirModal(tipo: 'usar' | 'reponer') {
  cantidad.value = 1
  nota.value = ''
  proyectoID.value = ''
  error.value = null
  modo.value = 'unidad'
  anadirTiempo.value = false
  tiempoUnidad.value = 'min'
  tiempoValor.value = 0
  modal.value = tipo
}

// Los botones rápidos de la lista llegan con ?accion=usar|reponer
onMounted(() => {
  const accion = route.query.accion
  if (accion !== 'usar' && accion !== 'reponer') return
  abrirModal(accion)
  // Sin esto, al recargar o volver atrás se abría otra vez.
  navigateTo({ path: route.path }, { replace: true })
})

async function confirmarModal() {
  error.value = null
  procesando.value = true
  try {
    // Mismos RPCs y convención de parámetros que la app iOS.
    if (modal.value === 'usar') {
      const { error: e } = await supabase.rpc('usar_hilo', {
        p_hilo_id: hiloID,
        // null (no ''): Postgres no puede castear '' a uuid
        p_proyecto_id: proyectoID.value || null,
        p_cantidad: String(cantidadConvertida.value),
        p_nota: nota.value || '',
      })
      if (e) throw e

      // Tiempo dedicado al proyecto (opcional), ligado al movimiento recién creado
      if (proyectoID.value && tiempoMinutos.value > 0) {
        const { data: movNuevo } = await supabase
          .from('movimientos_hilo')
          .select('id')
          .eq('hilo_id', hiloID)
          .eq('tipo', 'uso')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        const { error: te } = await supabase.from('tiempos_proyecto').insert({
          user_id: userID(user.value),
          proyecto_id: proyectoID.value,
          minutos: tiempoMinutos.value,
          nota: nota.value || null,
          movimiento_id: (movNuevo as any)?.id ?? null,
        })
        if (te) throw te
      }
    } else {
      // También convertida: se puede reponer en g/m/ovillos indistintamente.
      const { error: e } = await supabase.rpc('reponer_hilo', {
        p_hilo_id: hiloID,
        p_cantidad: String(cantidadConvertida.value),
        p_nota: nota.value || '',
      })
      if (e) throw e
    }
    modal.value = null
    await refresh()
    await refreshNuxtData('resumen_hilos')
  } catch (e: any) {
    error.value = e.message ?? 'No se pudo registrar'
  } finally {
    procesando.value = false
  }
}

const modalEliminar = ref(false)
const eliminando = ref(false)
const errorEliminar = ref<string | null>(null)

async function eliminar() {
  errorEliminar.value = null
  eliminando.value = true
  const { error: e } = await supabase.from('hilos').delete().eq('id', hiloID)
  eliminando.value = false
  if (e) {
    errorEliminar.value = e.message
    return
  }
  modalEliminar.value = false
  await refreshNuxtData('resumen_hilos')
  navigateTo('/inicio')
}

const tipoLabel: Record<string, string> = {
  uso: 'Uso', reposicion: 'Reposición', ajuste: 'Ajuste', inicial: 'Inicial',
}

// ¿El movimiento es editable/eliminable? Solo uso y reposición.
function editable(mov: any): boolean {
  return mov.tipo === 'uso' || mov.tipo === 'reposicion'
}

// --- Editar movimiento ---
const movEdit = ref<any | null>(null)
const editCantidad = ref(0)
const editProyecto = ref('')
const editNota = ref('')
const editProcesando = ref(false)
const editError = ref<string | null>(null)

// Tiempo dedicado dentro de la edición (solo usos con proyecto)
const editAnadirTiempo = ref(false)
const editTiempoUnidad = ref<'min' | 'horas'>('min')
const editTiempoValor = ref<number>(0)

const editTiempoMinutos = computed(() => {
  if (!editAnadirTiempo.value || !editTiempoValor.value || editTiempoValor.value <= 0) return 0
  return editTiempoUnidad.value === 'horas' ? editTiempoValor.value * 60 : editTiempoValor.value
})

function abrirEditarMov(mov: any) {
  movEdit.value = mov
  editCantidad.value = Math.abs(Number(mov.cantidad))
  editProyecto.value = mov.proyecto_id ?? ''
  editNota.value = mov.nota ?? ''
  editError.value = null

  // Tiempo ya registrado para este movimiento (si lo hay)
  const mins = Number(mov.tiempo?.[0]?.minutos ?? 0)
  if (mins > 0) {
    editAnadirTiempo.value = true
    if (mins % 60 === 0) { editTiempoUnidad.value = 'horas'; editTiempoValor.value = mins / 60 }
    else { editTiempoUnidad.value = 'min'; editTiempoValor.value = mins }
  } else {
    editAnadirTiempo.value = false
    editTiempoUnidad.value = 'min'
    editTiempoValor.value = 0
  }
}

async function guardarEdicionMov() {
  editError.value = null
  editProcesando.value = true
  try {
    const esUso = movEdit.value.tipo === 'uso'
    const { error: e } = await supabase.rpc('editar_movimiento_hilo', {
      p_id: movEdit.value.id,
      p_cantidad: String(editCantidad.value),
      p_proyecto_id: esUso ? (editProyecto.value || null) : null,
      p_nota: editNota.value || '',
      p_minutos: esUso ? editTiempoMinutos.value : null,
    })
    if (e) throw e
    movEdit.value = null
    await refresh()
    await refreshNuxtData('resumen_hilos')
  } catch (e: any) {
    editError.value = e.message ?? 'No se pudo guardar'
  } finally {
    editProcesando.value = false
  }
}

// --- Eliminar movimiento ---
const movDelete = ref<any | null>(null)
const eliminandoMov = ref(false)
const errorEliminarMov = ref<string | null>(null)

async function confirmarEliminarMov() {
  errorEliminarMov.value = null
  eliminandoMov.value = true
  try {
    const { error: e } = await supabase.rpc('eliminar_movimiento_hilo', { p_id: movDelete.value.id })
    if (e) throw e
    movDelete.value = null
    await refresh()
    await refreshNuxtData('resumen_hilos')
  } catch (e: any) {
    errorEliminarMov.value = e.message ?? 'No se pudo eliminar'
  } finally {
    eliminandoMov.value = false
  }
}
</script>

<template>
  <main>
    <CabeceraApp :titulo="hilo?.nombre ?? 'Hilo'" :subtitulo="hilo?.marca ?? undefined" volver="/inicio" volver-texto="Mis hilos" angosta>
      <template #acciones>
        <MenuAcciones v-if="hilo" :editar-a="`/hilos/${hiloID}/editar`" @eliminar="errorEliminar = null; modalEliminar = true" />
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">

    <CargandoApp v-if="status === 'pending'" />

    <template v-else-if="hilo">
      <!-- Card principal -->
      <section class="tarjeta p-5 text-center">
        <img
          v-if="hilo.imagen_url"
          :src="hilo.imagen_url"
          class="mb-4 h-44 w-full rounded-2xl object-cover"
          alt=""
        >
        <OvilloColor v-else :color="hilo.color" :z="132" class="mx-auto" />

        <p class="cifra mt-3 text-5xl">
          {{ cifra(hilo.cantidad_actual) }} {{ hilo.unidad }}
        </p>

        <p
          v-if="ovillosDe(hilo.cantidad_actual, hilo.unidad, hilo.peso_por_ovillo, hilo.metros_por_ovillo) != null"
          class="mt-1 text-sm font-medium text-rosa"
        >
          ≈ {{ formatoOvillos(ovillosDe(hilo.cantidad_actual, hilo.unidad, hilo.peso_por_ovillo, hilo.metros_por_ovillo)!) }}
        </p>

        <template v-if="cantidadInicial">
          <p class="mt-1 text-sm text-texto2">
            de {{ cifra(cantidadInicial) }} {{ hilo.unidad }}
          </p>
          <div class="mx-6 mt-3 h-2 overflow-hidden rounded-full bg-crema">
            <div
              class="h-full rounded-full"
              :class="stockBajo ? 'bg-poco-text' : 'bg-verde-text'"
              :style="{ width: `${porcentaje}%` }"
            />
          </div>
        </template>

        <p
          v-if="stockBajo"
          class="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-poco-bg px-3 py-1.5 text-sm font-semibold text-poco-text"
        >
          <IconoApp n="alerta" :z="18" /> Se está acabando
        </p>

        <div class="mt-5 flex gap-3">
          <button
            class="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-durazno-bg py-3.5 font-bold text-durazno-text"
            @click="abrirModal('usar')"
          >
            <IconoApp n="usar" /> Usar
          </button>
          <button
            class="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-verde-bg py-3.5 font-bold text-verde-text"
            @click="abrirModal('reponer')"
          >
            <IconoApp n="mas" /> Reponer
          </button>
        </div>
      </section>

      <!-- Detalles -->
      <section class="mt-6">
        <h3 class="mb-3 font-bold">Detalles</h3>
        <div class="grid grid-cols-2 gap-3">
          <div v-if="hilo.color" class="celda"><span>Color</span><i class="mt-1 block h-6 w-full rounded-lg border border-borde" :style="{ background: hilo.color }" /></div>
          <div v-if="hilo.lote" class="celda"><span>Lote</span>{{ hilo.lote }}</div>
          <div v-if="hilo.composicion" class="celda"><span>Composición</span>{{ hilo.composicion }}</div>
          <div v-if="hilo.grosor != null" class="celda"><span>Grosor</span>{{ GROSOR_LABELS[hilo.grosor] }}</div>
          <div v-if="hilo.aguja_recomendada" class="celda"><span>Aguja</span>{{ hilo.aguja_recomendada }}</div>
          <div v-if="hilo.costo" class="celda"><span>Costo</span>{{ dinero(hilo.costo) }}</div>
          <div v-if="hilo.peso_por_ovillo" class="celda"><span>Peso/ovillo</span>{{ hilo.peso_por_ovillo }} g</div>
          <div v-if="hilo.metros_por_ovillo" class="celda"><span>Metros/ovillo</span>{{ hilo.metros_por_ovillo }} m</div>
          <div v-if="hilo.descripcion" class="celda col-span-2"><span>Descripción</span>{{ hilo.descripcion }}</div>
        </div>
      </section>

      <!-- Historial -->
      <section class="mt-6">
        <h3 class="mb-3 font-bold">Historial</h3>
        <p v-if="!movimientos.length" class="py-6 text-center text-sm text-texto2">
          Sin movimientos registrados
        </p>
        <ul v-else class="space-y-2">
          <li
            v-for="mov in movimientos"
            :key="mov.id"
            class="flex items-center gap-3 tarjeta p-3"
          >
            <span
              class="flex h-9 w-9 items-center justify-center rounded-full text-sm"
              :class="mov.tipo === 'uso' ? 'bg-durazno-bg text-durazno-text' : 'bg-verde-bg text-verde-text'"
            >
              <IconoApp :n="mov.tipo === 'uso' ? 'usar' : 'mas'" :z="18" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium">
                {{ tipoLabel[mov.tipo] ?? mov.tipo }}
                <span :class="mov.tipo === 'uso' ? 'text-durazno-text' : 'text-verde-text'" class="font-bold">
                  {{ mov.tipo === 'uso' ? '−' : '+' }}{{ cifra(Math.abs(mov.cantidad)) }} {{ hilo.unidad }}
                </span>
              </p>
              <p v-if="mov.proyecto?.nombre" class="text-xs text-texto2">{{ mov.proyecto.nombre }}</p>
              <p v-if="mov.nota" class="text-xs text-texto2">{{ mov.nota }}</p>
            </div>
            <div class="flex shrink-0 flex-col items-end gap-1.5">
              <time class="text-xs text-texto2">
                {{ new Date(mov.created_at).toLocaleDateString('es-CO') }}
              </time>
              <div v-if="editable(mov)" class="flex gap-1">
                <button
                  class="flex h-9 w-9 items-center justify-center rounded-xl border border-borde bg-blanco text-texto2"
                  aria-label="Editar movimiento"
                  @click="abrirEditarMov(mov)"
                >
                  <IconoApp n="editar" :z="18" />
                </button>
                <button
                  class="flex h-9 w-9 items-center justify-center rounded-xl bg-poco-bg text-poco-text"
                  aria-label="Eliminar movimiento"
                  @click="errorEliminarMov = null; movDelete = mov"
                >
                  <IconoApp n="basura" :z="18" />
                </button>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <VacioApp v-else titulo="No encontramos este hilo" texto="Puede que se haya eliminado o que falle la conexión." personaje="pinguino-gris">
      <NuxtLink to="/inicio" class="inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Volver a la lista</NuxtLink>
    </VacioApp>
    </div>

    <!-- Modal usar / reponer -->
    <div
      v-if="modal"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center"
      @click.self="modal = null"
    >
      <div class="w-full max-w-md hoja rounded-t-3xl bg-crema p-6 sm:rounded-3xl">
        <h3 class="text-center text-lg font-bold">
          {{ modal === 'usar' ? 'Usar hilo' : 'Reponer hilo' }}
        </h3>
        <p class="mb-4 mt-1 text-center text-xs text-texto2">
          {{ modal === 'usar'
            ? 'Ingresa cuánto hilo usaste, no lo que te queda'
            : 'Ingresa cuánto hilo agregaste al inventario' }}
        </p>

        <!-- Selector de unidad (usar y reponer, si hay datos de ovillo) -->
        <div v-if="modosDisponibles.length > 1" class="mb-3 flex gap-2">
          <button
            v-for="m in modosDisponibles" :key="m"
            class="flex-1 rounded-xl border py-2 text-sm font-medium"
            :class="modo === m ? 'border-rosa bg-rosa-pastel text-rosa' : 'border-borde bg-blanco text-texto2'"
            @click="modo = m"
          >
            {{ etiquetaModo(m) }}
          </button>
        </div>

        <label class="mb-1 block text-sm text-texto2">
          {{ modal === 'usar' ? 'Cantidad que usaste' : 'Cantidad que agregaste' }} ({{ etiquetaModo(modo) }})
          <input
            v-model.number="cantidad"
            type="number" min="0" step="any"
            :placeholder="modal === 'usar'
              ? `Ingresa el hilo que utilizaste (en ${etiquetaModo(modo)})`
              : `Ingresa el hilo que agregaste (en ${etiquetaModo(modo)})`"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none placeholder:text-texto2/80 focus:border-rosa"
          >
        </label>

        <p v-if="modo !== 'unidad'" class="mb-2 text-center text-xs text-texto2">
          ≈ {{ cifra(cantidadConvertida) }} {{ hilo?.unidad }}
        </p>
        <p v-if="stockInsuficiente" class="mb-2 text-xs text-poco-text">
          No tienes suficiente cantidad. Disponible: {{ cifra(hilo?.cantidad_actual ?? 0) }} {{ hilo?.unidad }}
        </p>
        <div class="mb-2" />

        <label v-if="modal === 'usar' && proyectos?.length" class="mb-3 block text-sm text-texto2">
          Proyecto (opcional)
          <select
            v-model="proyectoID"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
          >
            <option value="">Sin proyecto</option>
            <option v-for="p in proyectos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          </select>
        </label>

        <!-- Tiempo dedicado (solo con proyecto seleccionado) -->
        <div v-if="modal === 'usar' && proyectoID" class="mb-3 rounded-xl border border-borde bg-blanco p-3">
          <label class="flex cursor-pointer items-center justify-between text-sm">
            <span class="font-medium">¿Añadir tiempo dedicado?</span>
            <input v-model="anadirTiempo" type="checkbox" class="h-4 w-4 accent-rosa">
          </label>
          <div v-if="anadirTiempo" class="mt-3 flex gap-2">
            <div class="flex rounded-xl border border-borde p-1">
              <button
                v-for="u in (['min', 'horas'] as const)" :key="u"
                type="button"
                class="rounded-lg px-3 py-1.5 text-sm font-medium"
                :class="tiempoUnidad === u ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
                @click="tiempoUnidad = u"
              >
                {{ u === 'min' ? 'Minutos' : 'Horas' }}
              </button>
            </div>
            <input
              v-model.number="tiempoValor"
              type="number" min="0" step="any"
              :placeholder="tiempoUnidad === 'min' ? 'Ej: 45' : 'Ej: 1.5'"
              class="min-w-0 flex-1 rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none placeholder:text-texto2/80 focus:border-rosa"
            >
          </div>
          <p v-if="anadirTiempo && tiempoUnidad === 'horas' && tiempoMinutos > 0" class="mt-2 text-center text-xs text-texto2">
            ≈ {{ tiempoMinutos }} min
          </p>
        </div>

        <label class="mb-4 block text-sm text-texto2">
          Nota (opcional)
          <input
            v-model="nota"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
          >
        </label>

        <p v-if="error" class="mb-3 rounded-xl bg-rosa-pastel px-4 py-2 text-sm text-rosa">{{ error }}</p>

        <div class="flex gap-3">
          <button class="flex-1 rounded-2xl border border-borde bg-blanco py-3" @click="modal = null">
            Cancelar
          </button>
          <button
            :disabled="procesando || cantidad <= 0 || stockInsuficiente"
            class="flex-1 rounded-2xl py-3 font-semibold text-sobre disabled:opacity-40"
            :class="modal === 'usar' ? 'bg-durazno-text' : 'bg-verde-text'"
            @click="confirmarModal"
          >
            {{ procesando ? 'Registrando…' : stockInsuficiente ? 'Stock insuficiente' : 'Confirmar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal editar movimiento -->
    <div
      v-if="movEdit"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center"
      @click.self="movEdit = null"
    >
      <div class="w-full max-w-md hoja rounded-t-3xl bg-crema p-6 sm:rounded-3xl">
        <h3 class="mb-4 text-center text-lg font-bold">
          Editar {{ movEdit.tipo === 'uso' ? 'uso' : 'reposición' }}
        </h3>

        <label class="mb-3 block text-sm text-texto2">
          Cantidad ({{ hilo?.unidad }})
          <input
            v-model.number="editCantidad"
            type="number" min="0" step="any"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
          >
        </label>

        <label v-if="movEdit.tipo === 'uso' && proyectos?.length" class="mb-3 block text-sm text-texto2">
          Proyecto
          <select
            v-model="editProyecto"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
          >
            <option value="">Sin proyecto</option>
            <option v-for="p in proyectos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          </select>
        </label>

        <!-- Tiempo dedicado (solo usos con proyecto) -->
        <div v-if="movEdit.tipo === 'uso' && editProyecto" class="mb-3 rounded-xl border border-borde bg-blanco p-3">
          <label class="flex cursor-pointer items-center justify-between text-sm">
            <span class="font-medium">Tiempo dedicado</span>
            <input v-model="editAnadirTiempo" type="checkbox" class="h-4 w-4 accent-rosa">
          </label>
          <div v-if="editAnadirTiempo" class="mt-3 flex gap-2">
            <div class="flex rounded-xl border border-borde p-1">
              <button
                v-for="u in (['min', 'horas'] as const)" :key="u"
                type="button"
                class="rounded-lg px-3 py-1.5 text-sm font-medium"
                :class="editTiempoUnidad === u ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
                @click="editTiempoUnidad = u"
              >
                {{ u === 'min' ? 'Minutos' : 'Horas' }}
              </button>
            </div>
            <input
              v-model.number="editTiempoValor"
              type="number" min="0" step="any"
              :placeholder="editTiempoUnidad === 'min' ? 'Ej: 45' : 'Ej: 1.5'"
              class="min-w-0 flex-1 rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none placeholder:text-texto2/80 focus:border-rosa"
            >
          </div>
          <p v-if="editAnadirTiempo && editTiempoUnidad === 'horas' && editTiempoMinutos > 0" class="mt-2 text-center text-xs text-texto2">
            ≈ {{ editTiempoMinutos }} min
          </p>
        </div>

        <label class="mb-4 block text-sm text-texto2">
          Nota (opcional)
          <input
            v-model="editNota"
            class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 outline-none focus:border-rosa"
          >
        </label>

        <p v-if="editError" class="mb-3 rounded-xl bg-rosa-pastel px-4 py-2 text-sm text-rosa">{{ editError }}</p>

        <div class="flex gap-3">
          <button class="flex-1 rounded-2xl border border-borde bg-blanco py-3" @click="movEdit = null">
            Cancelar
          </button>
          <button
            :disabled="editProcesando || editCantidad <= 0"
            class="flex-1 rounded-2xl bg-rosa py-3 font-semibold text-sobre disabled:opacity-40"
            @click="guardarEdicionMov"
          >
            {{ editProcesando ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Confirmación de eliminación de movimiento -->
    <ConfirmModal
      :abierto="!!movDelete"
      titulo="¿Eliminar movimiento?"
      mensaje="Se ajustará el stock y, si era un uso con tiempo, también se descontará ese tiempo del proyecto."
      :procesando="eliminandoMov"
      :error="errorEliminarMov"
      @confirmar="confirmarEliminarMov"
      @cancelar="movDelete = null"
    />

    <!-- Confirmación de eliminación -->
    <ConfirmModal
      :abierto="modalEliminar"
      titulo="¿Eliminar hilo?"
      mensaje="Esta acción no se puede deshacer. Se perderá el historial de movimientos."
      :procesando="eliminando"
      :error="errorEliminar"
      @confirmar="eliminar"
      @cancelar="modalEliminar = false"
    />
  </main>
</template>

<style scoped>
.celda {
  @apply rounded-2xl border border-borde bg-blanco p-3 text-sm font-bold;
}
.celda span {
  @apply block text-xs font-normal text-texto2;
}
</style>
