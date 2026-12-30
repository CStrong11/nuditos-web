<script setup lang="ts">
import { NuxtLink } from '#components'

const route = useRoute()
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const proyectoID = route.params.id as string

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
    supabase.from('perfiles').select('*').maybeSingle(),
  ])
  if (proyectoRes.error) throw proyectoRes.error
  return {
    proyecto: proyectoRes.data as any,
    gastos: (gastosRes.data ?? []) as unknown as GastoMovimiento[],
    gastosInsumo: (gastosInsumoRes.data ?? []) as unknown as GastoInsumo[],
    tiempos: (tiemposRes.data ?? []) as RegistroTiempo[],
    valorHora: Number((perfilRes.data as any)?.valor_hora ?? 0),
    gananciaBase: ((perfilRes.data as any)?.ganancia ?? null) as number | null,
  }
})

const proyecto = computed(() => data.value?.proyecto)
const gastos = computed(() => data.value?.gastos ?? [])
const gastosInsumo = computed(() => data.value?.gastosInsumo ?? [])

const tiempos = computed(() => data.value?.tiempos ?? [])

// --- Tiempo y mano de obra ---
const minutosTotales = computed(() =>
  tiempos.value.reduce((s, t) => s + Number(t.minutos), 0),
)
const valorHora = computed(() => data.value?.valorHora ?? 0)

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
function pedirBorrarTiempo() {
  errorTiempo.value = null
  tiempoABorrar.value = tiempoEditado.value
  tiempoEditado.value = null
}

// --- Lo que cuesta y en cuánto venderlo ---
const costo = computed(() => costoProyecto(gastos.value, gastosInsumo.value, minutosTotales.value, valorHora.value))
const ganancia = computed(() => gananciaDe(proyecto.value, { ganancia: data.value?.gananciaBase }))
const precio = computed(() => precioSugerido(costo.value.total, ganancia.value))
const sinRegistros = computed(() => !gastos.value.length && !gastosInsumo.value.length && !tiempos.value.length)
const subtitulo = computed(() => {
  const p = proyecto.value
  if (!p) return undefined
  return [ESTADOS[p.estado ?? 'en_progreso'], minutosTotales.value ? duracion(minutosTotales.value) : ''].filter(Boolean).join(' · ')
})

const OPCIONES = [20, 30, 50, 100]
const ajustando = ref(false)
const otra = ref(false)
const pct = ref<number | null>(null)
const paraTodos = ref(false)
const guardandoPct = ref(false)
const errorPct = ref<string | null>(null)
const pctValido = computed(() => typeof pct.value === 'number' && pct.value >= 0 && pct.value <= 1000)

function abrirAjuste() {
  pct.value = ganancia.value
  otra.value = !OPCIONES.includes(ganancia.value)
  paraTodos.value = false
  errorPct.value = null
  ajustando.value = true
}

async function guardarPct() {
  if (!pctValido.value || guardandoPct.value) return
  guardandoPct.value = true
  errorPct.value = null
  const { data: hechas, error } = await supabase.from('proyectos').update({ ganancia: pct.value }).eq('id', proyectoID).select('id')
  let fallo: any = error ?? (hechas?.length ? null : { message: 'No se pudo guardar. Revisa que tu plan esté activo.' })
  if (!fallo && paraTodos.value) {
    fallo = (await supabase.from('perfiles').update({ ganancia: pct.value }).eq('id', userID(user.value))).error
  }
  guardandoPct.value = false
  if (fallo) {
    // PGRST204: la columna todavía no existe en la base.
    errorPct.value = fallo.code === 'PGRST204' ? 'Esta opción todavía no está lista. Inténtalo más tarde.' : fallo.message
    return
  }
  ajustando.value = false
  await refresh()
}

// --- Lo que has usado: hilos, insumos y tiempo en una sola lista ---
interface Uso { id: string, tipo: 'hilo' | 'insumo' | 'tiempo', material?: string, nombre: string, color?: string | null, detalle: string, nota?: string | null, fecha: string, costo: number | null, tiempo?: RegistroTiempo }
const costoTiempo = (min: number) => valorHora.value > 0 ? min / 60 * valorHora.value : null

const porFecha = computed<Uso[]>(() => [
  ...gastos.value.map(m => ({ id: m.id, tipo: 'hilo' as const, material: m.hilo_id, nombre: m.hilo?.nombre ?? 'Hilo', color: m.hilo?.color, detalle: `${cifra(Math.abs(m.cantidad))} ${m.hilo?.unidad ?? ''}`, nota: m.nota, fecha: m.created_at, costo: costoEstimado(m) })),
  ...gastosInsumo.value.map(m => ({ id: m.id, tipo: 'insumo' as const, material: m.insumo_id, nombre: m.insumo?.nombre ?? 'Insumo', detalle: textoInsumo(m.cantidad, m.insumo), nota: m.nota, fecha: m.created_at, costo: costoEstimadoInsumo(m) })),
  ...tiempos.value.map(t => ({ id: t.id, tipo: 'tiempo' as const, nombre: 'Tejiendo', detalle: duracion(t.minutos), nota: t.nota, fecha: t.created_at, costo: costoTiempo(Number(t.minutos)), tiempo: t })),
].sort((a, b) => b.fecha.localeCompare(a.fecha)))

// El total de cada material, del que más cuesta al que menos.
const porMaterial = computed<Uso[]>(() => {
  const grupos = new Map<string, Uso[]>()
  for (const u of porFecha.value) grupos.set(u.material ?? 'tiempo', [...(grupos.get(u.material ?? 'tiempo') ?? []), u])
  return [...grupos].map(([id, usos]) => {
    const u = usos[0]!
    const base = u.tipo === 'hilo' ? gastos.value.filter(m => m.hilo_id === id) : gastosInsumo.value.filter(m => m.insumo_id === id)
    const cantidad = (base as { cantidad: number }[]).reduce((s, m) => s + Math.abs(Number(m.cantidad)), 0)
    const total = u.tipo === 'tiempo' ? duracion(minutosTotales.value)
      : u.tipo === 'hilo' ? `${cifra(cantidad)} ${gastos.value.find(m => m.hilo_id === id)?.hilo?.unidad ?? ''}`
        : textoInsumo(cantidad, gastosInsumo.value.find(m => m.insumo_id === id)?.insumo)
    return { ...u, id, nota: null, tiempo: undefined, detalle: `${total} en ${usos.length} ${usos.length === 1 ? 'registro' : 'registros'}`, costo: usos.some(x => x.costo != null) ? usos.reduce((s, x) => s + (x.costo ?? 0), 0) : null }
  }).sort((a, b) => (b.costo ?? -1) - (a.costo ?? -1))
})
const vista = ref<'fecha' | 'material'>('fecha')
const TOPE = 8
const verTodo = ref(false)
const usos = computed(() => vista.value === 'fecha' ? porFecha.value : porMaterial.value)
const usosVisibles = computed(() => verTodo.value ? usos.value : usos.value.slice(0, TOPE))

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
    <CabeceraApp :titulo="proyecto?.nombre ?? 'Proyecto'" :subtitulo="subtitulo" :imagen="proyecto?.imagen_url" color="crema" volver="/proyectos" volver-texto="Proyectos" angosta>
      <template #acciones>
        <MenuAcciones v-if="proyecto" @editar="abrirEditar" @eliminar="errorEliminar = null; modalEliminar = true" />
      </template>
    </CabeceraApp>
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">

    <CargandoApp v-if="status === 'pending'" />

    <template v-else-if="proyecto">
      <p v-if="proyecto.descripcion" class="mb-4 text-texto2">{{ proyecto.descripcion }}</p>

      <!-- Sin registros todavía -->
      <section v-if="sinRegistros" class="tarjeta p-6 text-center">
        <h2 class="text-xl font-extrabold">¿Cuánto cuesta hacerlo?</h2>
        <p class="mx-auto mt-1 max-w-sm text-texto2">Registra los hilos, los insumos y el tiempo, y aquí verás su costo y en cuánto venderlo.</p>
      </section>

      <!-- Lo que cuesta -->
      <section v-else class="tarjeta p-5">
        <h2 class="font-bold">Te cuesta hacerlo</h2>
        <p class="cifra mb-3 mt-0.5 text-4xl">{{ dineroRedondo(costo.total) }}</p>
        <BarraCosto v-if="costo.total > 0" :costo="costo" />
        <div v-if="costo.sinPrecio.length || (minutosTotales > 0 && !(valorHora > 0))" class="mt-4 space-y-2 border-t border-borde pt-3 text-sm">
          <NuxtLink v-if="minutosTotales > 0 && !(valorHora > 0)" to="/perfil" class="aviso">
            <IconoApp n="reloj" :z="20" class="text-poco-text" />
            <span class="flex-1">Tu tiempo no está sumando: falta el valor de tu hora.</span>
            <b class="text-rosa">Definir</b>
          </NuxtLink>
          <NuxtLink v-for="m in costo.sinPrecio" :key="m.ruta" :to="m.ruta" class="aviso">
            <IconoApp n="alerta" :z="20" class="text-poco-text" />
            <span class="min-w-0 flex-1"><b>{{ m.nombre }}</b> no está sumando: le falta el precio.</span>
            <b class="text-rosa">Completar</b>
          </NuxtLink>
        </div>
      </section>

      <!-- En cuánto venderlo -->
      <section v-if="costo.total > 0" class="mt-3 flex items-center gap-3 rounded-[22px] bg-verde-bg p-5">
        <div class="min-w-0 flex-1">
          <h2 class="font-bold">Precio sugerido</h2>
          <p class="cifra mt-0.5 text-4xl">{{ dineroRedondo(precio) }}</p>
          <p class="mt-1 text-sm">Ganas {{ dineroRedondo(precio - costo.total) }} ({{ cifra(ganancia) }} %)</p>
        </div>
        <button type="button" class="shrink-0 rounded-2xl bg-blanco px-4 py-3 font-bold text-verde-text" @click="abrirAjuste">Ajustar</button>
      </section>

      <NuxtLink :to="`/registrar?proyecto=${proyectoID}`" class="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-rosa py-3.5 font-bold text-sobre">
        <IconoApp n="mas" :z="20" /> Registrar lo que usé
      </NuxtLink>

      <!-- Lo que has usado -->
      <section v-if="!sinRegistros" class="mt-7">
        <h2 class="mb-3 text-xl font-extrabold">Lo que has usado</h2>
        <div class="mb-3 flex rounded-2xl border border-borde bg-blanco p-1">
          <button
            v-for="v in ([['fecha', 'Por fecha'], ['material', 'Por material']] as const)" :key="v[0]" type="button" :aria-pressed="vista === v[0]"
            class="min-h-[40px] flex-1 rounded-xl text-sm font-bold" :class="vista === v[0] ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
            @click="vista = v[0]; verTodo = false"
          >{{ v[1] }}</button>
        </div>
        <ul class="space-y-2.5">
          <li v-for="u in usosVisibles" :key="u.id">
            <component
              :is="u.material ? NuxtLink : u.tiempo ? 'button' : 'div'" :to="u.material ? `/${u.tipo}s/${u.material}` : undefined" :type="u.tiempo ? 'button' : undefined"
              :aria-label="u.tiempo ? `Corregir el tiempo: ${u.detalle}, ${fechaCorta(u.fecha)}` : undefined"
              class="tarjeta flex w-full items-center gap-3 bg-blanco p-3.5 text-left" @click="u.tiempo && editarTiempo(u.tiempo)"
            >
              <OvilloColor v-if="u.tipo === 'hilo'" :color="u.color" :z="40" />
              <span v-else class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" :class="u.tipo === 'tiempo' ? 'bg-verde-bg text-verde-text' : 'bg-celeste text-texto'"><IconoApp :n="u.tipo === 'tiempo' ? 'reloj' : 'insumos'" /></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-bold">{{ u.nombre }}</span>
                <span class="block text-sm text-texto2">{{ u.detalle }}<template v-if="vista === 'fecha'"> · {{ fechaCorta(u.fecha) }}</template></span>
                <span v-if="u.nota" class="block text-sm text-texto2">{{ u.nota }}</span>
              </span>
              <span v-if="u.costo != null" class="shrink-0 font-titulo font-extrabold">{{ dineroRedondo(u.costo) }}</span>
              <span v-else class="shrink-0 text-sm text-texto2">{{ u.tipo === 'tiempo' ? 'sin valor' : 'sin precio' }}</span>
              <IconoApp v-if="u.tiempo" n="editar" :z="18" class="text-texto2" />
              <IconoApp v-else-if="u.material" n="sigue" :z="18" class="text-texto2" />
            </component>
          </li>
        </ul>
        <button v-if="usos.length > TOPE" type="button" class="mt-3 w-full rounded-2xl bg-rosa-pastel py-3 font-bold text-rosa" @click="verTodo = !verTodo">{{ verTodo ? 'Ver menos' : `Ver los ${usos.length}` }}</button>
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
            v-for="(label, id) in ESTADOS" :key="id"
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
      <button :disabled="procesandoTiempo" class="mb-3 mt-1 w-full py-3 font-bold text-poco-text" @click="pedirBorrarTiempo">Eliminar este tiempo</button>
    </HojaApp>

    <HojaApp v-if="ajustando" titulo="¿Cuánto quieres ganar?" @cerrar="ajustando = false">
      <div class="grid grid-cols-5 gap-2">
        <button
          v-for="o in OPCIONES" :key="o" type="button" class="opcion" :class="!otra && pct === o ? 'elegida' : ''" :aria-pressed="!otra && pct === o"
          @click="otra = false; pct = o"
        >{{ o }} %</button>
        <button type="button" class="opcion" :class="otra ? 'elegida' : ''" :aria-pressed="otra" @click="otra = true">Otro</button>
      </div>
      <label v-if="otra" class="mt-3 flex items-center gap-3 rounded-2xl border border-borde bg-blanco px-4 focus-within:border-rosa">
        <span class="flex-1 font-bold">Porcentaje</span>
        <input v-model.number="pct" type="number" inputmode="decimal" min="0" max="1000" step="any" class="w-24 bg-transparent py-3.5 text-right text-lg font-bold outline-none">
        <span class="text-texto2">%</span>
      </label>
      <dl class="mt-4 space-y-1.5 rounded-[22px] bg-verde-bg p-4">
        <div class="flex justify-between"><dt>Te cuesta</dt><dd>{{ dineroRedondo(costo.total) }}</dd></div>
        <div class="flex justify-between"><dt>Tu ganancia</dt><dd>{{ pctValido ? dineroRedondo(precioSugerido(costo.total, pct!) - costo.total) : '—' }}</dd></div>
        <div class="flex items-baseline justify-between font-bold"><dt>Precio sugerido</dt><dd class="cifra text-2xl">{{ pctValido ? dineroRedondo(precioSugerido(costo.total, pct!)) : '—' }}</dd></div>
      </dl>
      <label class="mt-4 flex items-start gap-3">
        <input v-model="paraTodos" type="checkbox" class="mt-0.5 h-6 w-6 shrink-0 accent-rosa">
        <span><b>Usarlo siempre</b><span class="block text-sm text-texto2">También en mis otros proyectos, menos los que ya ajusté.</span></span>
      </label>
      <p v-if="errorPct" role="alert" class="mt-3 rounded-2xl bg-poco-bg px-4 py-3 text-sm text-poco-text">{{ errorPct }}</p>
      <button :disabled="!pctValido || guardandoPct" class="mb-3 mt-4 w-full rounded-2xl bg-rosa py-3.5 font-bold text-sobre disabled:opacity-40" @click="guardarPct">{{ guardandoPct ? 'Guardando…' : 'Guardar' }}</button>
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

<style scoped>
.aviso { @apply flex min-h-[44px] items-center gap-2.5; }
.opcion { @apply min-h-[52px] rounded-2xl border border-borde bg-blanco text-[15px] font-bold text-texto; }
.elegida { @apply border-rosa bg-rosa text-sobre; }
</style>
