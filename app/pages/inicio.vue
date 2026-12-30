<script setup lang="ts">
import { NuxtLink } from '#components'

// Lo primero que se ve: lo que se está tejiendo, lo que falta comprar y el mes.
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const route = useRoute()
const { tieneAcceso } = useSuscripcion()
const { iniciarTour } = useTour()

// Tour de bienvenida: una vez por cuenta nueva, o con ?tour=1 desde el perfil.
onMounted(() => { setTimeout(() => iniciarTour(route.query.tour === '1'), 600) })

const { data, status, error, refresh } = await useAsyncData('inicio', async () => {
  const mes = inicioDeMes().toISOString()
  const ultimos = (tabla: string) => {
    const q = supabase.from(tabla).select('proyecto_id, created_at')
    return (tabla === 'tiempos_proyecto' ? q : q.eq('tipo', 'uso')).order('created_at', { ascending: false }).limit(40)
  }
  const [perfil, proyectos, hilos, insumos, uh, ui, ut, mesH, mesI, mesT] = await Promise.all([
    supabase.from('perfiles').select('nombre, valor_hora').maybeSingle(),
    supabase.from('proyectos').select('id, nombre, estado, imagen_url, created_at'),
    supabase.from('hilos').select('id, nombre, marca, color, imagen_url, unidad, cantidad_actual, cantidad_minima, peso_por_ovillo, metros_por_ovillo, costo'),
    supabase.from('insumos').select('*'),
    ultimos('movimientos_hilo'), ultimos('movimientos_insumo'), ultimos('tiempos_proyecto'),
    supabase.from('movimientos_hilo').select(GASTO_SELECT).eq('tipo', 'uso').gte('created_at', mes),
    supabase.from('movimientos_insumo').select(GASTO_INSUMO_SELECT).eq('tipo', 'uso').gte('created_at', mes),
    supabase.from('tiempos_proyecto').select('minutos').gte('created_at', mes),
  ])
  const fallo = proyectos.error ?? hilos.error ?? insumos.error
  if (fallo) throw fallo

  const valorHora = Number((perfil.data as any)?.valor_hora ?? 0)
  const usos = [...(uh.data ?? []), ...(ui.data ?? []), ...(ut.data ?? [])] as { proyecto_id: string | null, created_at: string }[]

  // En progreso, del que se tocó más hace poco al que menos.
  const toque = (p: any) => usos.filter(u => u.proyecto_id === p.id).reduce((m, u) => u.created_at > m ? u.created_at : m, '')
  const vivos = ((proyectos.data ?? []) as any[]).filter(p => (p.estado ?? 'en_progreso') === 'en_progreso')
    .map(p => ({ ...p, toque: toque(p) }))
    .sort((a, b) => b.toque.localeCompare(a.toque) || String(b.created_at).localeCompare(String(a.created_at)))
  const primeros = vivos.slice(0, 3), ids = primeros.map(p => p.id)
  const [gh, gi, gt] = ids.length
    ? await Promise.all([
        supabase.from('movimientos_hilo').select(GASTO_SELECT).eq('tipo', 'uso').in('proyecto_id', ids),
        supabase.from('movimientos_insumo').select(GASTO_INSUMO_SELECT).eq('tipo', 'uso').in('proyecto_id', ids),
        supabase.from('tiempos_proyecto').select('proyecto_id, minutos').in('proyecto_id', ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]

  const materiales = [...(hilos.data ?? []).map(materialDeHilo), ...(insumos.data ?? []).map(materialDeInsumo)]
  const delMes = costoProyecto((mesH.data ?? []) as any, (mesI.data ?? []) as any, 0, 0)
  return {
    nombre: (perfil.data as any)?.nombre as string | null,
    hayHilos: !!hilos.data?.length,
    hayProyectos: !!proyectos.data?.length,
    hayUsos: usos.length > 0,
    enProgreso: vivos.length,
    tejiendo: primeros.map((p) => {
      const suyo = (x: any) => x.proyecto_id === p.id
      const h = ((gh.data ?? []) as any[]).filter(suyo), i = ((gi.data ?? []) as any[]).filter(suyo)
      const minutos = ((gt.data ?? []) as any[]).filter(suyo).reduce((s, t) => s + Number(t.minutos), 0)
      const distintos = new Map(h.map(m => [m.hilo_id, m.hilo?.color ?? null]))
      return { id: p.id as string, nombre: p.nombre as string, imagen: p.imagen_url as string | null, minutos, hilos: distintos.size, colores: [...distintos.values()].slice(0, 3) as (string | null)[], total: costoProyecto(h, i, minutos, valorHora).total }
    }),
    // Lo más urgente primero.
    porComprar: materiales.filter(m => m.minimo > 0 && m.disponible <= m.minimo).sort((a, b) => a.disponible / a.minimo - b.disponible / b.minimo),
    gastoMes: delMes.total,
    minutosMes: ((mesT.data ?? []) as any[]).reduce((s, t) => s + Number(t.minutos), 0),
  }
})

const nombre = computed(() => {
  const n = data.value?.nombre ?? user.value?.user_metadata?.full_name ?? user.value?.user_metadata?.nombre
  return n ? String(n).trim().split(/\s+/)[0] : ''
})
const principal = computed(() => data.value?.tejiendo[0])
const verTodo = ref(false)
const compras = computed(() => (data.value?.porComprar ?? []).slice(0, verTodo.value ? undefined : 3))

function detalle(p: { minutos: number, hilos: number }) {
  return [p.minutos ? duracion(p.minutos) : '', p.hilos ? `${p.hilos} ${p.hilos === 1 ? 'hilo' : 'hilos'}` : ''].filter(Boolean).join(' · ')
}

// Guía para quien empieza; desaparece sola cuando completa los tres pasos.
const pasos = computed(() => {
  const d = data.value, si = (r: string) => tieneAcceso.value ? r : '/plan'
  return [
    { hecho: !!d?.hayHilos, titulo: 'Agrega tus hilos', texto: 'Con su cantidad y lo que costaron.', ruta: si('/hilos/nuevo') },
    { hecho: !!d?.hayProyectos, titulo: 'Crea un proyecto', texto: 'Lo que estás tejiendo ahora.', ruta: si('/proyectos?nuevo=1') },
    { hecho: !!d?.hayUsos, titulo: 'Registra lo que usaste', texto: 'Y la app te dice cuánto te cuesta.', ruta: '/registrar' },
  ]
})
const siguiente = computed(() => pasos.value.findIndex(p => !p.hecho))
</script>

<template>
  <main>
    <CabeceraApp :titulo="nombre ? `¡Hola, ${nombre}!` : '¡Hola!'" subtitulo="¿Qué vas a tejer hoy?" personaje="pinguino-rosa" />
    <div class="mx-auto max-w-3xl px-4 pb-8 pt-2">

    <CargandoApp v-if="status === 'pending' && !data" />

    <VacioApp v-else-if="error || !data" titulo="No pudimos cargar tu taller" texto="Revisa tu conexión. Tus datos están guardados." personaje="pinguino-gris">
      <button class="rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre" @click="refresh()">Intentar de nuevo</button>
    </VacioApp>

    <div v-else class="space-y-7">
      <!-- Primeros pasos -->
      <section v-if="siguiente >= 0" data-tour="empezar">
        <h2 class="titulo">Empieza por aquí</h2>
        <ol class="space-y-2.5">
          <li v-for="(p, i) in pasos" :key="p.titulo">
            <component
              :is="p.hecho ? 'div' : NuxtLink" :to="p.hecho ? undefined : p.ruta"
              class="tarjeta flex items-center gap-3 p-4" :class="i === siguiente ? '!border-rosa' : ''"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-titulo text-lg font-extrabold" :class="p.hecho ? 'bg-verde-bg text-verde-text' : i === siguiente ? 'bg-rosa text-sobre' : 'bg-rosa-pastel text-rosa'">
                <IconoApp v-if="p.hecho" n="listo" :z="20" /><template v-else>{{ i + 1 }}</template>
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-bold">{{ p.titulo }}<span v-if="p.hecho" class="sr-only"> (hecho)</span></span>
                <span v-if="!p.hecho" class="block text-sm text-texto2">{{ p.texto }}</span>
              </span>
              <IconoApp v-if="!p.hecho" n="sigue" :z="18" class="text-texto2" />
            </component>
          </li>
        </ol>
      </section>

      <!-- Sigue tejiendo -->
      <section v-if="principal">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="titulo">Sigue tejiendo</h2>
          <NuxtLink v-if="data.enProgreso > 3" to="/proyectos" class="py-1 text-sm font-bold text-rosa">Ver los {{ data.enProgreso }}</NuxtLink>
        </div>
        <article class="rounded-[22px] p-4" style="background: rgb(var(--portada-crema))">
          <NuxtLink :to="`/proyectos/${principal.id}`" class="flex items-center gap-4">
            <img v-if="principal.imagen" :src="principal.imagen" alt="" class="h-20 w-20 shrink-0 rounded-2xl object-cover">
            <span v-else class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-blanco" aria-hidden="true">
              <OvilloColor v-for="(c, i) in principal.colores" :key="i" :color="c" :z="principal.colores.length > 1 ? 36 : 50" :class="i ? '-ml-4' : ''" />
              <IconoApp v-if="!principal.colores.length" n="proyectos" :z="34" class="text-rosa" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate font-titulo text-xl font-extrabold leading-tight">{{ principal.nombre }}</span>
              <span v-if="detalle(principal)" class="block text-texto">{{ detalle(principal) }}</span>
              <span class="mt-0.5 block text-texto">
                <template v-if="principal.total > 0">Te va costando <b class="font-extrabold">{{ dineroRedondo(principal.total) }}</b></template>
                <template v-else>Anota lo que uses y verás cuánto te cuesta</template>
              </span>
            </span>
          </NuxtLink>
          <div class="mt-4 flex gap-2">
            <NuxtLink :to="`/registrar?proyecto=${principal.id}`" class="flex-1 rounded-2xl bg-rosa px-4 py-3.5 text-center font-bold text-sobre">Registrar lo que usé</NuxtLink>
            <NuxtLink :to="`/proyectos/${principal.id}`" class="rounded-2xl bg-blanco px-6 py-3.5 font-bold text-texto" :aria-label="`Ver ${principal.nombre}`">Ver</NuxtLink>
          </div>
        </article>
        <ul v-if="data.tejiendo.length > 1" class="mt-3 space-y-2.5">
          <li v-for="p in data.tejiendo.slice(1)" :key="p.id">
            <NuxtLink :to="`/proyectos/${p.id}`" class="tarjeta flex items-center gap-3 p-3.5">
              <span class="min-w-0 flex-1">
                <span class="block truncate font-bold">{{ p.nombre }}</span>
                <span v-if="detalle(p) || !p.total" class="block text-sm text-texto2">{{ detalle(p) || 'Sin registros todavía' }}</span>
              </span>
              <span v-if="p.total > 0" class="font-titulo font-extrabold">{{ dineroRedondo(p.total) }}</span>
              <IconoApp n="sigue" :z="18" class="text-texto2" />
            </NuxtLink>
          </li>
        </ul>
      </section>
      <section v-else-if="siguiente < 0">
        <h2 class="titulo">Sigue tejiendo</h2>
        <div class="tarjeta p-5 text-center">
          <p class="text-texto2">No tienes nada en progreso.</p>
          <NuxtLink :to="tieneAcceso ? '/proyectos?nuevo=1' : '/plan'" class="mt-3 inline-block rounded-2xl bg-rosa px-5 py-3 font-bold text-sobre">Empezar un proyecto</NuxtLink>
        </div>
      </section>

      <!-- Por comprar -->
      <section v-if="data.porComprar.length">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="titulo">Por comprar</h2>
          <button v-if="data.porComprar.length > 3" class="py-1 text-sm font-bold text-rosa" :aria-expanded="verTodo" @click="verTodo = !verTodo">{{ verTodo ? 'Ver menos' : `Ver los ${data.porComprar.length}` }}</button>
        </div>
        <ul class="space-y-2.5">
          <li v-for="m in compras" :key="m.clave" class="tarjeta flex items-center gap-3 p-3.5">
            <NuxtLink :to="`/${m.tipo}s/${m.id}`" class="flex min-w-0 flex-1 items-center gap-3">
              <MaterialIcono :m="m" />
              <span class="min-w-0 flex-1">
                <span class="block truncate font-bold">{{ m.nombre }}</span>
                <span class="block text-sm font-bold text-poco-text">{{ m.disponible > 0 ? `Te ${m.disponible / m.modos[0]!.factor === 1 ? 'queda' : 'quedan'} ${enModo(m.disponible, m.modos[0]!)}` : 'Se acabó' }}</span>
              </span>
            </NuxtLink>
            <NuxtLink :to="tieneAcceso ? `/${m.tipo}s/${m.id}?accion=reponer` : '/plan'" class="rounded-2xl bg-verde-bg px-4 py-3 text-sm font-bold text-verde-text" :aria-label="`Reponer ${m.nombre}`">Reponer</NuxtLink>
          </li>
        </ul>
      </section>

      <!-- Este mes -->
      <section v-if="data.hayUsos">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="titulo">Este mes</h2>
          <NuxtLink to="/resumen" class="py-1 text-sm font-bold text-rosa">Ver resumen</NuxtLink>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-[22px] bg-verde-bg p-4">
            <p class="text-sm font-bold">En materiales</p>
            <p class="cifra mt-1 text-2xl sm:text-3xl">{{ dineroRedondo(data.gastoMes) }}</p>
          </div>
          <div class="rounded-[22px] bg-celeste p-4">
            <p class="text-sm font-bold">Tejiendo</p>
            <p class="cifra mt-1 text-2xl sm:text-3xl">{{ duracion(data.minutosMes) }}</p>
          </div>
        </div>
      </section>
    </div>
    </div>
  </main>
</template>

<style scoped>
.titulo { @apply mb-3 text-xl font-extrabold; }
</style>
