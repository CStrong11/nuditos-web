<script setup lang="ts">
// Registrar de una vez todo lo de un rato de tejido: hilos, insumos y tiempo.
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const route = useRoute()
const { tieneAcceso } = useSuscripcion()

const { data, status, error: errorCarga, refresh } = await useAsyncData('registrar', async () => {
  const [hilos, insumos, proyectos, perfil, ultimo] = await Promise.all([
    supabase.from('hilos').select('id, nombre, marca, color, imagen_url, unidad, cantidad_actual, cantidad_minima, peso_por_ovillo, metros_por_ovillo, costo').order('nombre'),
    supabase.from('insumos').select('*').order('nombre'),
    supabase.from('proyectos').select('id, nombre, estado').order('nombre'),
    supabase.from('perfiles').select('valor_hora').maybeSingle(),
    supabase.from('movimientos_hilo').select('proyecto_id').eq('tipo', 'uso').not('proyecto_id', 'is', null).order('created_at', { ascending: false }).limit(1),
  ])
  const fallo = hilos.error ?? insumos.error ?? proyectos.error
  if (fallo) throw fallo
  return {
    materiales: [...(hilos.data ?? []).map(materialDeHilo), ...(insumos.data ?? []).map(materialDeInsumo)],
    proyectos: (proyectos.data ?? []) as { id: string, nombre: string, estado: string | null }[],
    valorHora: Number((perfil.data as any)?.valor_hora ?? 0),
    ultimo: ((ultimo.data ?? []) as any[])[0]?.proyecto_id as string | undefined,
  }
})

// El borrador vive fuera de la pantalla: si sale a crear un hilo y vuelve, sigue ahí.
const borrador = useState('registro', () => ({
  proyecto: null as string | null, // null = sin decidir; '' = sin proyecto
  lineas: [] as LineaRegistro[],
  minutos: 0,
  nota: '',
}))

const mapa = computed(() => new Map((data.value?.materiales ?? []).map(m => [m.clave, m])))
const vivos = computed(() => (data.value?.proyectos ?? []).filter(p => (p.estado ?? 'en_progreso') === 'en_progreso'))
const otros = computed(() => (data.value?.proyectos ?? []).filter(p => (p.estado ?? 'en_progreso') !== 'en_progreso'))

// Proyecto: el que viene en la dirección; si no, el último que se tejió y sigue en progreso.
let pedidoVisto = false
watch(data, (d) => {
  if (!d) return
  const existe = (id?: string | null) => !!id && d.proyectos.some(p => p.id === id)
  const pedido = String(route.query.proyecto ?? '')
  if (!pedidoVisto && existe(pedido)) borrador.value.proyecto = pedido
  else if (borrador.value.proyecto && !existe(borrador.value.proyecto)) borrador.value.proyecto = null
  pedidoVisto = true
  if (borrador.value.proyecto == null) {
    const sugerido = vivos.value.find(p => p.id === d.ultimo) ?? (vivos.value.length === 1 ? vivos.value[0] : undefined)
    borrador.value.proyecto = sugerido?.id ?? null
  }
  borrador.value.lineas = borrador.value.lineas.filter(l => mapa.value.has(l.clave))
}, { immediate: true })
const proyecto = computed(() => data.value?.proyectos.find(p => p.id === borrador.value.proyecto) ?? null)

// --- Lo que ya se usó en ese proyecto, a un toque ---
const usados = ref<string[]>([])
watch(() => proyecto.value?.id, async (id) => {
  usados.value = []
  if (!id || import.meta.server) return
  const [h, i] = await Promise.all([
    supabase.from('movimientos_hilo').select('hilo_id, created_at').eq('proyecto_id', id).eq('tipo', 'uso').order('created_at', { ascending: false }),
    supabase.from('movimientos_insumo').select('insumo_id, created_at').eq('proyecto_id', id).eq('tipo', 'uso').order('created_at', { ascending: false }),
  ])
  if (proyecto.value?.id !== id) return
  usados.value = [...new Set([...((h.data ?? []) as any[]).map(x => `h:${x.hilo_id}`), ...((i.data ?? []) as any[]).map(x => `i:${x.insumo_id}`)])]
}, { immediate: true })
const atajos = computed(() => usados.value
  .map(c => mapa.value.get(c)).filter((m): m is Material => !!m && m.disponible > 0)
  .filter(m => !borrador.value.lineas.some(l => l.clave === m.clave)).slice(0, 8))

// --- Materiales ---
const intento = ref(false)
function agregar(claves: string[]) {
  for (const clave of claves) {
    const m = mapa.value.get(clave)
    if (m && !borrador.value.lineas.some(l => l.clave === clave)) borrador.value.lineas.push({ clave, modo: m.modos[0]!.id, cantidad: null })
  }
  intento.value = false
}
function quitar(clave: string) { borrador.value.lineas = borrador.value.lineas.filter(l => l.clave !== clave) }

const filas = computed(() => borrador.value.lineas.flatMap((linea) => {
  const m = mapa.value.get(linea.clave)
  if (!m) return []
  const modo = m.modos.find(x => x.id === linea.modo) ?? m.modos[0]!
  let base = (Number(linea.cantidad) || 0) * modo.factor
  // «Todo lo que queda» en ovillos puede pasarse por una milésima al convertir.
  if (Math.abs(base - m.disponible) < 0.005) base = m.disponible
  return [{ linea, m, modo, base, falta: !(base > 0), pasado: base > m.disponible, costo: m.costo == null ? null : base * m.costo }]
}))

function cambiarModo(l: LineaRegistro, id: string) {
  if (l.modo === id) return
  l.modo = id
  l.cantidad = null
}
function mover(f: (typeof filas.value)[number], signo: 1 | -1) {
  const n = Math.round(((Number(f.linea.cantidad) || 0) + signo * f.modo.paso) * 100) / 100
  f.linea.cantidad = n > 0 ? n : null
}

// --- Elegir materiales ---
const eligiendo = ref(false)
const buscar = ref('')
const ver = ref<'todo' | 'hilo' | 'insumo'>('todo')
const marcados = ref<string[]>([])
const hayDeLosDos = computed(() => new Set((data.value?.materiales ?? []).map(m => m.tipo)).size > 1)
const lista = computed(() => {
  const q = buscar.value.trim().toLowerCase()
  return (data.value?.materiales ?? []).filter(m =>
    (ver.value === 'todo' || m.tipo === ver.value)
    && !borrador.value.lineas.some(l => l.clave === m.clave)
    && (!q || m.nombre.toLowerCase().includes(q) || m.marca?.toLowerCase().includes(q)))
})
function abrirLista() { buscar.value = ''; ver.value = 'todo'; marcados.value = []; eligiendo.value = true }
function marcar(c: string) { marcados.value = marcados.value.includes(c) ? marcados.value.filter(x => x !== c) : [...marcados.value, c] }
function ponerMarcados() { agregar(marcados.value); eligiendo.value = false }

// --- Elegir o crear proyecto ---
const eligiendoProyecto = ref(false)
const nuevoProyecto = ref('')
const creando = ref(false)
const errorProyecto = ref<string | null>(null)
function abrirProyectos() { nuevoProyecto.value = ''; errorProyecto.value = null; eligiendoProyecto.value = true }
function elegirProyecto(id: string) { borrador.value.proyecto = id; eligiendoProyecto.value = false }
async function crearProyecto() {
  const nombre = nuevoProyecto.value.trim()
  if (!nombre || creando.value) return
  creando.value = true
  errorProyecto.value = null
  const { data: p, error } = await supabase.from('proyectos')
    .insert({ user_id: userID(user.value), nombre, estado: 'en_progreso' }).select('id, nombre, estado').single()
  creando.value = false
  if (error || !p) { errorProyecto.value = error?.message ?? 'No se pudo crear'; return }
  data.value = { ...data.value!, proyectos: [...data.value!.proyectos, p as any] }
  elegirProyecto((p as any).id)
}

// --- Tiempo ---
const RATOS = [30, 60, 120]
const otroTiempo = ref(borrador.value.minutos > 0 && !RATOS.includes(borrador.value.minutos))
function rato(m: number) {
  const mismo = !otroTiempo.value && borrador.value.minutos === m
  otroTiempo.value = false
  borrador.value.minutos = mismo ? 0 : m
}
function abrirOtro() { otroTiempo.value = !otroTiempo.value; borrador.value.minutos = 0 }
const minutos = computed(() => proyecto.value ? borrador.value.minutos : 0)

// --- Cuentas ---
const materialesCosto = computed(() => filas.value.reduce((s, f) => s + (f.pasado ? 0 : f.costo ?? 0), 0))
const manoObra = computed(() => minutos.value / 60 * (data.value?.valorHora ?? 0))
const sinPrecio = computed(() => filas.value.filter(f => f.costo == null && !f.falta).length)
const total = computed(() => materialesCosto.value + manoObra.value)
const vacio = computed(() => !filas.value.length && !minutos.value)

// --- Guardar ---
interface Hecho { proyecto: { id: string, nombre: string } | null, cosas: string[], total: number, pocos: string[] }
const guardando = ref(false)
const error = ref<string | null>(null)
const hecho = ref<Hecho | null>(null)
const guardadas = ref<{ texto: string, costo: number, clave?: string }[]>([])
// Si algo falla a mitad de camino, los atajos de proyecto quedan fijos hasta terminar.
const aMedias = computed(() => guardadas.value.length > 0)

/// Sin código de la base de datos, lo que falló fue la conexión: no sabemos si alcanzó a guardar.
function motivo(e: any, que: string) {
  return e?.code
    ? `No se pudo guardar ${que}: ${String(e.message).replace(/\.$/, '')}.`
    : `Se cortó la conexión guardando ${que}. Antes de repetirlo, mira si ya quedó anotado.`
}

async function guardar() {
  if (guardando.value) return
  error.value = null
  intento.value = true
  if (vacio.value && !aMedias.value) { error.value = 'Agrega lo que usaste o el tiempo que tejiste.'; return }
  if (filas.value.some(f => f.falta)) { error.value = 'Escribe cuánto usaste de cada material, o quítalo con la ✕.'; return }
  if (filas.value.some(f => f.pasado)) { error.value = 'Hay un material con más cantidad de la que tienes.'; return }

  if (borrador.value.proyecto == null) { error.value = 'Elige para qué proyecto es, o «Sin proyecto».'; return }

  guardando.value = true
  const destino = proyecto.value
  const nota = borrador.value.nota.trim()
  let paso = ''
  try {
    // Uno por uno. Lo que ya quedó sale del borrador, así un reintento no lo repite.
    for (const f of [...filas.value]) {
      paso = `«${f.m.nombre}»`
      const { error: e } = f.m.tipo === 'hilo'
        ? await supabase.rpc('usar_hilo', { p_hilo_id: f.m.id, p_proyecto_id: destino?.id ?? null, p_cantidad: String(f.base), p_nota: nota })
        : await supabase.rpc('usar_insumo', { p_insumo_id: f.m.id, p_cantidad: f.base, p_proyecto_id: destino?.id ?? null, p_nota: nota || null })
      if (e) throw e
      guardadas.value.push({ texto: `${enModo(f.base, f.modo)} de ${f.m.nombre}`, costo: f.costo ?? 0, clave: f.m.clave })
      quitar(f.m.clave)
    }
    if (minutos.value > 0 && destino) {
      paso = 'el tiempo'
      const { error: e } = await supabase.from('tiempos_proyecto').insert({
        user_id: userID(user.value), proyecto_id: destino.id, minutos: minutos.value, nota: nota || null,
      })
      if (e) throw e
      guardadas.value.push({ texto: `${duracion(minutos.value)} de tejido`, costo: manoObra.value })
      borrador.value.minutos = 0
      otroTiempo.value = false
    }
  } catch (e: any) {
    const ya = guardadas.value.length
    error.value = motivo(e, paso) + (ya ? ` Lo demás ya quedó: ${guardadas.value.map(g => g.texto).join(', ')}.` : '')
    await refresh()
    guardando.value = false
    return
  }

  await refresh()
  hecho.value = {
    proyecto: destino,
    cosas: guardadas.value.map(g => g.texto),
    total: guardadas.value.reduce((s, g) => s + g.costo, 0),
    pocos: guardadas.value.flatMap((g) => {
      const m = g.clave ? mapa.value.get(g.clave) : undefined
      return m && m.minimo > 0 && m.disponible <= m.minimo ? [`${m.nombre} (${enModo(m.disponible, m.modos[0]!)})`] : []
    }),
  }
  guardadas.value = []
  borrador.value = { proyecto: destino?.id ?? null, lineas: [], minutos: 0, nota: '' }
  intento.value = false
  guardando.value = false
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <main>
    <CabeceraApp
      :titulo="hecho ? '¡Quedó anotado!' : '¿Qué usaste?'"
      :subtitulo="hecho ? 'Tus cuentas están al día' : 'Hilos, insumos y tiempo'"
      color="crema" personaje="abejita" angosta
    />
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">

    <VacioApp v-if="!tieneAcceso" titulo="Tu cuenta está en solo lectura" texto="Tus datos siguen aquí. Activa tu plan para volver a registrar." personaje="pinguino-gris">
      <NuxtLink to="/plan" class="inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Ver planes</NuxtLink>
    </VacioApp>

    <CargandoApp v-else-if="status === 'pending' && !data" />

    <VacioApp v-else-if="errorCarga || !data" titulo="No pudimos cargar tus materiales" texto="Revisa tu conexión. Tus datos están guardados." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="refresh()">Intentar de nuevo</button>
    </VacioApp>

    <!-- Listo -->
    <template v-else-if="hecho">
      <section class="tarjeta p-5">
        <p class="font-bold">{{ hecho.proyecto ? `Se sumó a ${hecho.proyecto.nombre}` : 'Se descontó de tu inventario' }}</p>
        <ul class="mt-3 space-y-2">
          <li v-for="c in hecho.cosas" :key="c" class="flex items-start gap-2"><IconoApp n="listo" :z="20" class="mt-0.5 text-verde-text" /> {{ c }}</li>
        </ul>
        <p v-if="hecho.total > 0" class="mt-4 rounded-2xl bg-verde-bg px-4 py-3 text-verde-text">
          <span class="text-sm font-bold">{{ hecho.proyecto ? 'Le suma al costo' : 'Costo estimado' }}</span>
          <span class="cifra block text-3xl">{{ dinero(Math.round(hecho.total)) }}</span>
        </p>
        <p v-if="hecho.pocos.length" class="mt-3 flex items-start gap-2 rounded-2xl bg-poco-bg px-4 py-3 text-sm font-bold text-poco-text">
          <IconoApp n="alerta" :z="20" /> <span>Se {{ hecho.pocos.length === 1 ? 'está' : 'están' }} acabando: {{ hecho.pocos.join(', ') }}</span>
        </p>
      </section>
      <div class="mt-4 flex flex-col gap-3 sm:flex-row">
        <NuxtLink v-if="hecho.proyecto" :to="`/proyectos/${hecho.proyecto.id}`" class="flex-1 truncate rounded-2xl bg-rosa px-5 py-3.5 text-center font-bold text-sobre">Ver {{ hecho.proyecto.nombre }}</NuxtLink>
        <button class="flex-1 rounded-2xl border border-borde bg-blanco px-5 py-3.5 font-bold text-rosa" @click="hecho = null">Registrar algo más</button>
      </div>
    </template>

    <form v-else @submit.prevent="guardar">
      <!-- Proyecto -->
      <button
        type="button" :disabled="aMedias" class="tarjeta flex w-full items-center gap-3 bg-blanco p-4 text-left disabled:opacity-60"
        @click="abrirProyectos"
      >
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rosa-pastel text-rosa"><IconoApp n="proyectos" /></span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm text-texto2">¿Para qué proyecto?</span>
          <span class="block truncate font-bold">{{ proyecto?.nombre ?? (borrador.proyecto === '' ? 'Sin proyecto' : 'Elige uno') }}</span>
        </span>
        <span class="shrink-0 text-sm font-bold text-rosa">{{ borrador.proyecto == null ? 'Elegir' : 'Cambiar' }}</span>
      </button>

      <!-- Materiales -->
      <h2 class="mb-3 mt-6 text-xl font-extrabold">Lo que usaste</h2>

      <div v-if="!data.materiales.length" class="tarjeta p-5 text-center">
        <p class="text-texto2">Aún no tienes hilos ni insumos guardados.</p>
        <NuxtLink to="/hilos/nuevo" class="mt-3 inline-block rounded-2xl bg-rosa-pastel px-5 py-3 font-bold text-rosa">Agregar mi primer hilo</NuxtLink>
      </div>

      <template v-else>
        <ul v-if="filas.length" class="mb-3 space-y-3">
          <li v-for="f in filas" :key="f.m.clave" class="tarjeta p-4" :class="f.pasado || (intento && f.falta) ? '!border-poco-text' : ''">
            <div class="flex items-center gap-3">
              <MaterialIcono :m="f.m" />
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold">{{ f.m.nombre }}</p>
                <p class="text-sm" :class="f.pasado ? 'font-bold text-poco-text' : 'text-texto2'">{{ f.pasado ? 'Solo tienes' : 'Tienes' }} {{ enModo(f.m.disponible, f.modo) }}</p>
              </div>
              <button type="button" class="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-texto2" :aria-label="`Quitar ${f.m.nombre}`" @click="quitar(f.m.clave)"><IconoApp n="cerrar" :z="20" /></button>
            </div>
            <div class="mt-3 flex items-stretch gap-2">
              <button type="button" class="redondo" :aria-label="`Menos ${f.m.nombre}`" :disabled="!f.linea.cantidad" @click="mover(f, -1)"><i class="block h-[2.5px] w-4 rounded bg-current" /></button>
              <label class="flex min-w-0 flex-1 items-baseline justify-center gap-1.5 rounded-2xl border border-borde bg-blanco px-3 py-2 focus-within:border-rosa">
                <input
                  v-model.number="f.linea.cantidad" type="number" inputmode="decimal" min="0" step="any" placeholder="0"
                  class="w-20 font-titulo font-extrabold leading-tight min-w-0 bg-transparent text-right text-2xl outline-none" :aria-label="`Cuánto usaste de ${f.m.nombre}, en ${f.modo.label}`"
                >
                <span class="font-bold text-texto2">{{ Number(f.linea.cantidad) === 1 ? f.modo.uno : f.modo.label }}</span>
              </label>
              <button type="button" class="redondo" :aria-label="`Más ${f.m.nombre}`" @click="mover(f, 1)"><IconoApp n="mas" :z="20" /></button>
            </div>
            <div v-if="f.m.modos.length > 1" class="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Medida">
              <button
                v-for="x in f.m.modos" :key="x.id" type="button" :aria-pressed="x.id === f.modo.id"
                class="min-h-[40px] min-w-[44px] rounded-full px-3.5 text-sm font-bold" :class="x.id === f.modo.id ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
                @click="cambiarModo(f.linea, x.id)"
              >{{ x.label }}</button>
              <span v-if="f.modo.factor !== 1 && !f.falta" class="ml-auto whitespace-nowrap text-sm text-texto2">= {{ enModo(f.base, { id: '', label: f.m.base, uno: f.m.base === 'unidades' ? 'unidad' : f.m.base, factor: 1, paso: 1 }) }}</span>
            </div>
          </li>
        </ul>

        <!-- Lo que ya lleva el proyecto -->
        <div v-if="atajos.length" class="mb-3">
          <p class="mb-2 text-sm text-texto2">Ya usaste en {{ proyecto?.nombre }}:</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="m in atajos" :key="m.clave" type="button"
              class="flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-borde bg-blanco py-1 pl-1.5 pr-4 text-sm font-bold"
              @click="agregar([m.clave])"
            ><MaterialIcono :m="m" :z="32" class="!rounded-full" /> <span class="truncate">{{ m.nombre }}</span></button>
          </div>
        </div>

        <button type="button" class="flex w-full items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-rosa/50 py-4 font-bold text-rosa" @click="abrirLista">
          <IconoApp n="mas" :z="20" /> {{ filas.length ? 'Agregar otro hilo o insumo' : 'Agregar hilos o insumos' }}
        </button>
      </template>

      <!-- Tiempo -->
      <h2 class="mb-3 mt-6 text-xl font-extrabold">¿Cuánto tiempo tejiste?</h2>
      <template v-if="proyecto">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="r in RATOS" :key="r" type="button" class="pastilla" :aria-pressed="!otroTiempo && borrador.minutos === r"
            :class="!otroTiempo && borrador.minutos === r ? 'border-rosa bg-rosa text-sobre' : 'border-borde bg-blanco text-texto'" @click="rato(r)"
          >{{ duracion(r) }}</button>
          <button type="button" class="pastilla" :aria-pressed="otroTiempo" :class="otroTiempo ? 'border-rosa bg-rosa text-sobre' : 'border-borde bg-blanco text-texto'" @click="abrirOtro">Otro</button>
        </div>
        <EntradaTiempo v-if="otroTiempo" v-model="borrador.minutos" class="mt-3" />
      </template>
      <p v-else class="text-texto2">El tiempo se guarda en un proyecto. <button type="button" class="font-bold text-rosa underline" @click="abrirProyectos">Elegir proyecto</button></p>

      <!-- Nota -->
      <label class="mt-6 block text-sm text-texto2">
        Nota (opcional)
        <input v-model="borrador.nota" placeholder="Ej: cuerpo y cabeza" class="mt-1 w-full rounded-2xl border border-borde bg-blanco px-4 py-3 text-base text-texto outline-none focus:border-rosa">
      </label>

      <!-- Cuentas y guardar -->
      <div v-if="total > 0" class="mt-6 rounded-[22px] bg-verde-bg p-4 text-verde-text">
        <p class="truncate text-sm font-bold">{{ proyecto ? `Le suma a ${proyecto.nombre}` : 'Costo estimado' }}</p>
        <p class="cifra text-3xl">{{ dinero(Math.round(total)) }}</p>
        <p v-if="materialesCosto > 0 && manoObra > 0" class="mt-1 text-sm">Materiales {{ dinero(Math.round(materialesCosto)) }} · Tu tiempo {{ dinero(Math.round(manoObra)) }}</p>
        <p v-if="sinPrecio" class="mt-1 text-sm">Sin contar {{ sinPrecio }} {{ sinPrecio === 1 ? 'material' : 'materiales' }} sin precio</p>
      </div>

      <p v-if="error" role="alert" class="mt-4 rounded-2xl bg-poco-bg px-4 py-3 text-sm font-bold text-poco-text">{{ error }}</p>

      <button type="submit" :disabled="guardando" class="mt-4 w-full rounded-2xl bg-rosa py-4 text-lg font-bold text-sobre disabled:opacity-60">
        {{ guardando ? 'Guardando…' : aMedias ? 'Guardar lo que falta' : 'Guardar todo' }}
      </button>
    </form>
    </div>

    <!-- Elegir materiales -->
    <HojaApp v-if="eligiendo" titulo="Elige lo que usaste" @cerrar="eligiendo = false">
      <input v-model="buscar" type="search" placeholder="Buscar por nombre o marca…" aria-label="Buscar materiales" class="mb-3 w-full rounded-2xl border border-borde bg-blanco px-4 py-3 outline-none focus:border-rosa">
      <div v-if="hayDeLosDos" class="mb-3 flex gap-2">
        <button
          v-for="(label, id) in { todo: 'Todo', hilo: 'Hilos', insumo: 'Insumos' }" :key="id" type="button" class="pastilla" :aria-pressed="ver === id"
          :class="ver === id ? 'border-rosa bg-rosa text-sobre' : 'border-borde bg-blanco text-texto'" @click="ver = id"
        >{{ label }}</button>
      </div>
      <ul class="min-h-[40dvh] space-y-2 pb-3">
        <li v-for="m in lista" :key="m.clave">
          <button
            type="button" :disabled="m.disponible <= 0" :aria-pressed="marcados.includes(m.clave)"
            class="flex w-full items-center gap-3 rounded-2xl border bg-blanco p-3 text-left"
            :class="marcados.includes(m.clave) ? 'border-rosa' : 'border-borde'" @click="marcar(m.clave)"
          >
            <MaterialIcono :m="m" :z="40" :class="m.disponible <= 0 ? 'opacity-50' : ''" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-bold">{{ m.nombre }}</span>
              <span class="block truncate text-sm text-texto2">{{ m.disponible > 0 ? enModo(m.disponible, m.modos[0]!) : 'Se acabó' }}<template v-if="m.marca"> · {{ m.marca }}</template></span>
            </span>
            <span v-if="m.disponible > 0" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2" :class="marcados.includes(m.clave) ? 'border-rosa bg-rosa text-sobre' : 'border-borde'"><IconoApp v-if="marcados.includes(m.clave)" n="listo" :z="17" /></span>
          </button>
        </li>
        <li v-if="!lista.length" class="py-6 text-center text-texto2">No hay más materiales con ese nombre.</li>
        <li class="pt-2 text-center text-sm text-texto2">
          ¿No está? Agrega un <NuxtLink to="/hilos/nuevo" class="font-bold text-rosa underline">hilo</NuxtLink> o un <NuxtLink to="/insumos/nuevo" class="font-bold text-rosa underline">insumo</NuxtLink>. Lo que ya anotaste te espera aquí.
        </li>
      </ul>
      <div class="pie-hoja sticky -mx-5 bg-crema px-5 pt-3">
        <button type="button" :disabled="!marcados.length" class="w-full rounded-2xl bg-rosa py-3.5 font-bold text-sobre disabled:opacity-40" @click="ponerMarcados">
          {{ marcados.length ? `Agregar ${marcados.length}` : 'Toca los que usaste' }}
        </button>
      </div>
    </HojaApp>

    <!-- Elegir proyecto -->
    <HojaApp v-if="eligiendoProyecto" titulo="¿Para qué proyecto?" @cerrar="eligiendoProyecto = false">
      <form class="mb-4 flex gap-2" @submit.prevent="crearProyecto">
        <input v-model="nuevoProyecto" placeholder="Nuevo proyecto…" aria-label="Nombre del proyecto nuevo" class="min-w-0 flex-1 rounded-2xl border border-borde bg-blanco px-4 py-3 outline-none focus:border-rosa">
        <button :disabled="!nuevoProyecto.trim() || creando" class="rounded-2xl bg-rosa px-5 font-bold text-sobre disabled:opacity-40">{{ creando ? '…' : 'Crear' }}</button>
      </form>
      <p v-if="errorProyecto" role="alert" class="mb-3 rounded-2xl bg-poco-bg px-4 py-3 text-sm font-bold text-poco-text">{{ errorProyecto }}</p>
      <template v-for="g in [{ t: 'En progreso', l: vivos }, { t: 'Pausados y terminados', l: otros }]" :key="g.t">
        <template v-if="g.l.length">
          <h3 class="mb-2 text-sm font-bold text-texto2">{{ g.t }}</h3>
          <ul class="mb-4 space-y-2">
            <li v-for="p in g.l" :key="p.id">
              <button type="button" class="opcion" :class="borrador.proyecto === p.id ? 'border-rosa text-rosa' : 'border-borde'" @click="elegirProyecto(p.id)">
                <span class="min-w-0 flex-1 truncate">{{ p.nombre }}</span><IconoApp v-if="borrador.proyecto === p.id" n="listo" :z="20" />
              </button>
            </li>
          </ul>
        </template>
      </template>
      <button type="button" class="opcion" :class="borrador.proyecto === '' ? 'border-rosa text-rosa' : 'border-borde'" @click="elegirProyecto('')">
        <span class="flex-1">Sin proyecto</span><IconoApp v-if="borrador.proyecto === ''" n="listo" :z="20" />
      </button>
    </HojaApp>
  </main>
</template>

<style scoped>
/* Pegado al borde de la hoja, tapando su relleno de abajo. */
.pie-hoja { --p: max(1.5rem, env(safe-area-inset-bottom)); bottom: calc(-1 * var(--p)); margin-bottom: calc(-1 * var(--p)); padding-bottom: calc(var(--p) - .25rem); }
.redondo { @apply flex w-14 shrink-0 items-center justify-center rounded-2xl bg-rosa-pastel text-rosa disabled:opacity-40; }
.pastilla { @apply min-h-[44px] rounded-full border px-5 font-bold; }
.opcion { @apply flex min-h-[52px] w-full items-center gap-3 rounded-2xl border bg-blanco px-4 py-3 text-left font-bold; }
input[type=number] { appearance: textfield; -moz-appearance: textfield; }
input[type=number]::-webkit-inner-spin-button { display: none; }
</style>
