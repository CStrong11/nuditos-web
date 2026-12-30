<script setup lang="ts">
// Los hilos en repisas: primero su foto, con un aro del color guardado; sin foto,
// un ovillo de ese color. Se achican a medida que se gastan.
export interface OvilloEstante {
  id: string
  nombre: string
  marca: string | null
  color: string | null
  imagen: string | null
  queda: string
  agotado: boolean
  bajo: boolean
  /// De 0 a 1: lo que queda frente a lo que había.
  lleno: number
}
const props = defineProps<{ hilos: OvilloEstante[] }>()

const orden = useCookie<'color' | 'marca'>('nd_estante_orden', { default: () => 'color', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
const SIN_MARCA = 'Sin marca'
const marcas = computed(() => new Set(props.hilos.map(h => h.marca?.trim() || SIN_MARCA)))
const porMarca = computed(() => orden.value === 'marca' && marcas.value.size > 1)

const repisas = computed(() => {
  const grupos = new Map<string, OvilloEstante[]>()
  for (const h of props.hilos) {
    const g = porMarca.value ? h.marca?.trim() || SIN_MARCA : familiaColor(h.color, h.nombre)
    grupos.set(g, [...(grupos.get(g) ?? []), h])
  }
  // Con pocos hilos quedaría uno por repisa: van seguidos, igual ordenados por color.
  if (!porMarca.value && props.hilos.length < grupos.size * 2) {
    grupos.clear()
    grupos.set('', [...props.hilos])
  }
  const lugar = (f: string) => (FAMILIAS as readonly string[]).indexOf(f)
  return [...grupos].map(([nombre, hilos]) => ({
    nombre,
    hilos: hilos.sort((a, b) => lugar(familiaColor(a.color, a.nombre)) - lugar(familiaColor(b.color, b.nombre)) || claridad(b.color) - claridad(a.color) || a.nombre.localeCompare(b.nombre)),
  })).sort((a, b) => porMarca.value
    ? Number(a.nombre === SIN_MARCA) - Number(b.nombre === SIN_MARCA) || a.nombre.localeCompare(b.nombre)
    : lugar(a.nombre) - lugar(b.nombre))
})
// La foto se achica menos, para que siempre se reconozca.
const tamano = (h: OvilloEstante) => Math.round((h.imagen ? 56 : 42) + (h.imagen ? 18 : 30) * Math.min(1, Math.max(0, h.lleno)))
</script>

<template>
  <div>
    <div v-if="marcas.size > 1" class="mb-5 flex gap-2" role="group" aria-label="Ordenar el estante">
      <button
        v-for="o in ([['color', 'Por color'], ['marca', 'Por marca']] as const)" :key="o[0]" type="button" :aria-pressed="orden === o[0]"
        class="min-h-[40px] rounded-full px-4 text-sm font-bold" :class="orden === o[0] ? 'bg-rosa-pastel text-rosa' : 'text-texto2'"
        @click="orden = o[0]"
      >{{ o[1] }}</button>
    </div>

    <section v-for="r in repisas" :key="r.nombre" class="mb-4">
      <h2 v-if="r.nombre" class="flex items-baseline gap-2 text-lg font-extrabold">{{ r.nombre }} <span class="text-sm font-bold text-texto2">{{ r.hilos.length }}<span class="sr-only"> {{ r.hilos.length === 1 ? 'hilo' : 'hilos' }}</span></span></h2>
      <ul class="repisa grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6">
        <li v-for="h in r.hilos" :key="h.id">
          <NuxtLink :to="`/hilos/${h.id}`" class="puesto">
            <span class="hueco">
              <span class="ovillo" :class="{ agotado: h.agotado }">
                <span v-if="h.imagen" class="foto" :style="{ width: `${tamano(h)}px`, height: `${tamano(h)}px`, background: h.color ?? undefined }"><img :src="h.imagen" alt="" loading="lazy"></span>
                <OvilloColor v-else :color="h.color" :z="tamano(h)" />
                <span v-if="h.bajo" class="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-crema bg-poco-text text-[11px] font-bold text-sobre" aria-hidden="true">!</span>
              </span>
            </span>
            <span class="nombre">{{ h.nombre }}</span>
            <span v-if="codigoColor(h.color)" class="max-w-full truncate text-[13px] leading-tight text-texto2">Color {{ codigoColor(h.color) }}</span>
            <span class="text-[13px] leading-tight" :class="h.bajo ? 'font-bold text-poco-text' : 'text-texto2'">{{ h.queda }}<span v-if="h.bajo && !h.agotado" class="sr-only">, se está acabando</span></span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.repisa { overflow: hidden; --madera: #DDB98A; --filo: #BF9562; }
html.oscuro .repisa { --madera: #6E553A; --filo: #4B3926; }
li { position: relative; }
/* La tabla sigue de largo hasta el borde, aunque la fila no esté llena. */
li::before { content: ''; position: absolute; top: 82px; left: 0; width: 100vw; height: 10px; background: linear-gradient(var(--madera) 70%, var(--filo) 70%); }
.puesto { position: relative; display: flex; flex-direction: column; align-items: center; padding: 0 5px 14px; text-align: center; }
.puesto:focus-visible { outline-offset: -3px !important; border-radius: 14px; }
.hueco { display: flex; align-items: flex-end; height: 83px; margin-bottom: 15px; }
.ovillo { position: relative; display: block; transform-origin: 50% 100%; }
.ovillo > :first-child { display: block; }
/* El aro es del color del hilo; la línea fina lo separa del fondo si es muy claro. */
.foto { padding: 5px; border-radius: 50%; background: rgb(var(--blanco)); box-shadow: inset 0 0 0 1px rgb(var(--texto) / .22); }
.foto img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.agotado > :first-child { opacity: .4; }
.nombre { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; max-width: 100%; overflow-wrap: anywhere; font-size: 14px; font-weight: 700; line-height: 1.2; }
@media (prefers-reduced-motion: no-preference) {
  .ovillo { transition: transform .25s cubic-bezier(.3, 1.6, .5, 1); animation: posa .45s cubic-bezier(.3, 1.4, .5, 1) backwards; }
  li:nth-child(3n + 2) .ovillo { animation-delay: .05s; }
  li:nth-child(3n) .ovillo { animation-delay: .1s; }
  @media (hover: hover) { .puesto:hover .ovillo { transform: translateY(-5px) rotate(-8deg); } }
}
@keyframes posa { from { transform: translateY(-16px); opacity: 0; } }
</style>
