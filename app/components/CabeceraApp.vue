<script setup lang="ts">
// Portada de las pantallas de la app: color, título y la hebra de la marca.
// Es la hermana de PortadaHilo (páginas públicas), pero con los colores del tema.
withDefaults(defineProps<{
  titulo: string
  subtitulo?: string
  color?: 'acento' | 'crema' | 'verde' | 'celeste'
  volver?: string
  volverTexto?: string
  personaje?: 'abejita' | 'pinguino-rosa' | 'pinguino-azul' | 'pinguino-gris'
  imagen?: string | null
  angosta?: boolean
}>(), { color: 'acento', volverTexto: 'Volver' })
const route = useRoute()
</script>

<template>
  <header class="cab" :style="{ background: `rgb(var(--portada-${color}))` }">
    <div class="mx-auto px-5" :class="angosta ? 'max-w-2xl' : 'max-w-3xl'">
      <div class="cab-in" :class="{ 'cab-con': personaje || imagen }">
        <div class="flex min-h-[40px] items-center justify-between gap-3">
          <NuxtLink v-if="volver" :to="volver" class="cab-marca -ml-1 py-1"><IconoApp n="volver" /> {{ volverTexto }}</NuxtLink>
          <span v-else class="cab-marca"><img src="/logo-web.webp" alt="" width="40" height="24"> <b>nuditoscol</b></span>
          <div class="flex items-center gap-2">
            <slot name="acciones" />
            <NuxtLink v-if="!volver && route.path !== '/perfil'" to="/perfil" aria-label="Perfil" data-tour="nav-perfil" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blanco text-rosa"><IconoApp n="perfil" :z="24" /></NuxtLink>
          </div>
        </div>
        <h1 class="mt-2 text-texto">{{ titulo }}</h1>
        <p v-if="subtitulo" class="cab-sub text-texto">{{ subtitulo }}</p>
        <slot />
        <img v-if="imagen" :src="imagen" alt="" class="cab-foto">
        <img v-else-if="personaje" :src="`/personajes/${personaje}.svg`" alt="" class="cab-pers">
      </div>
    </div>
    <div class="cab-hilo" aria-hidden="true"><i /><b /><u /></div>
  </header>
</template>

<style scoped>
.cab { position: relative; z-index: 5; }
.cab-in { position: relative; padding: 14px 0 46px; }
.cab-marca { display: flex; align-items: center; gap: 8px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 18px; color: rgb(var(--acento)); color: color-mix(in srgb, rgb(var(--acento)) 72%, rgb(var(--texto))); }
/* En celulares muy angostos caben el botón y el perfil, no el nombre. */
@media (max-width: 379px) { .cab-marca b { display: none; } }
h1 { font-weight: 800; font-size: clamp(30px, 8vw, 38px); line-height: 1.06; letter-spacing: -.02em; overflow-wrap: anywhere; }
.cab-sub { margin-top: 2px; font-size: 16px; font-weight: 600; opacity: .88; }
.cab-con h1, .cab-con .cab-sub { max-width: calc(100% - 118px); }
.cab-pers { position: absolute; right: 0; bottom: 6px; width: 112px; height: auto; pointer-events: none; }
/* Con foto, el título nunca baja de la altura que ella necesita. */
.cab-foto { position: absolute; right: 0; bottom: 34px; width: 96px; height: 96px; border-radius: 22px; object-fit: cover; border: 4px solid rgb(var(--blanco)); }
.cab-in:has(.cab-foto) { min-height: 188px; }
/* La hebra con máscaras: así toma los colores del tema, también de noche. */
.cab-hilo { position: absolute; left: 0; right: 0; bottom: -1px; height: 32px; pointer-events: none; }
.cab-hilo > * { position: absolute; inset: 0; }
.cab-hilo i { background: rgb(var(--crema)); --m: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='32' viewBox='0 0 240 48'%3E%3Cpath d='M0 48V24C60 0 60 0 120 24S180 48 240 24V48Z'/%3E%3C/svg%3E"); }
.cab-hilo b { background: rgb(var(--acento)); --m: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='32' viewBox='0 0 240 48'%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24' fill='none' stroke='%23000' stroke-width='9'/%3E%3C/svg%3E"); }
.cab-hilo u { background: rgb(var(--portada-acento)); opacity: .75; --m: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='32' viewBox='0 0 240 48'%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24' pathLength='600' fill='none' stroke='%23000' stroke-width='9' stroke-dasharray='2 4'/%3E%3C/svg%3E"); }
.cab-hilo > * { -webkit-mask: var(--m) center top / 160px 32px repeat-x; mask: var(--m) center top / 160px 32px repeat-x; }
@media (min-width: 640px) { .cab-pers { width: 132px; right: 60px; } .cab-con h1, .cab-con .cab-sub { max-width: calc(100% - 206px); } }
@media (prefers-reduced-motion: no-preference) {
  .cab-pers { animation: cab-asoma .7s cubic-bezier(.3, 1.35, .5, 1) .15s backwards; clip-path: inset(-20px 0 0); }
}
@keyframes cab-asoma { from { translate: 0 60%; opacity: 0; } }
</style>
