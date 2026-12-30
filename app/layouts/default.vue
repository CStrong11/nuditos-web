<script setup lang="ts">
const tabs = [
  { to: '/inicio', label: 'Hilos', icon: 'hilos', tourId: 'nav-hilos' },
  { to: '/insumos', label: 'Insumos', icon: 'insumos', tourId: 'nav-insumos' },
  { to: '/registrar', label: 'Registrar', icon: 'mas', tourId: 'nav-registrar' },
  { to: '/proyectos', label: 'Proyectos', icon: 'proyectos', tourId: 'nav-proyectos' },
  { to: '/resumen', label: 'Resumen', icon: 'resumen', tourId: 'nav-resumen' },
] as const

useHead({ link: FUENTES })

const route = useRoute()
const entrando = useEntradaPlantilla()
const user = useSupabaseUser()
const supabase = useSupabaseClient()
const { cargar: cargarSuscripcion } = useSuscripcion()

onMounted(() => {
  cargarSuscripcion()
  // Si la usuaria llegó con un código de referido (?ref= guardado en el login),
  // lo registramos una sola vez ahora que ya hay sesión.
  const ref = localStorage.getItem('nd_ref')
  if (ref && user.value) {
    supabase.rpc('registrar_referido', { p_codigo: ref }).finally(() => localStorage.removeItem('nd_ref'))
  }
})

// Desde un proyecto, «Registrar» ya va con ese proyecto elegido.
function destino(to: string): string {
  const p = to === '/registrar' ? /^\/proyectos\/([^/]+)$/.exec(route.path)?.[1] : null
  return p ? `/registrar?proyecto=${p}` : to
}

function activa(to: string): boolean {
  if (to === '/inicio') return route.path === '/inicio' || route.path.startsWith('/hilos')
  return route.path.startsWith(to)
}
</script>

<template>
  <div class="nd-app barra-abajo" :class="{ 'pag-enter-active': entrando }">
    <!-- Aviso de trial / modo solo lectura -->
    <AccesoBanner v-if="user" class="pt-3" />

    <!-- Aviso para definir el valor por hora -->
    <ValorHoraBanner v-if="user" />

    <slot />

    <nav class="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-blanco/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="Secciones">
      <div class="mx-auto flex max-w-3xl justify-around">
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="destino(tab.to)"
          :data-tour="tab.tourId"
          class="relative flex flex-1 flex-col items-center gap-0.5 px-1 py-2 text-[11.5px] font-bold sm:text-xs"
          :aria-current="activa(tab.to) ? 'page' : undefined"
          :class="activa(tab.to) ? 'text-rosa' : 'text-texto2'"
        >
          <span v-if="tab.icon === 'mas'" class="-mt-7 mb-0.5 flex h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-blanco bg-rosa text-sobre" :class="activa(tab.to) ? 'salta' : ''">
            <IconoApp n="mas" :z="28" />
          </span>
          <span v-else class="flex h-8 w-14 items-center justify-center rounded-full" :class="activa(tab.to) ? 'salta bg-rosa-pastel' : ''">
            <IconoApp :n="tab.icon" :z="25" />
          </span>
          {{ tab.label }}
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>

<style scoped>
.barra-abajo { padding-bottom: calc(6rem + env(safe-area-inset-bottom)); }
/* El ícono de la pestaña da un saltico al entrar. */
@media (prefers-reduced-motion: no-preference) { .salta { animation: salta .45s cubic-bezier(.3, 1.5, .5, 1); } }
@keyframes salta { 35% { transform: translateY(-6px) scale(1.14) rotate(-6deg); } }
</style>
