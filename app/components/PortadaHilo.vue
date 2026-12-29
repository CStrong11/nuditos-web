<script setup lang="ts">
// Portada de color de las páginas públicas. Termina en una hebra de hilo; lo que
// vaya en `asoma` queda detrás de ella, como si se asomara.
defineProps<{ color: string }>()
</script>

<template>
  <section class="ph" :style="{ background: color }">
    <div class="ph-in"><slot /></div>
    <slot name="asoma" />
    <div class="ph-hilo" aria-hidden="true" />
  </section>
</template>

<style scoped>
.ph { position: relative; overflow: hidden; }
.ph-in { position: relative; z-index: 2; max-width: 1160px; margin: 0 auto; padding: clamp(44px, 6vw, 76px) 22px 78px; }
/* La parte de abajo de la hebra es del color de la página: sirve con cualquier portada. */
.ph-hilo { position: absolute; z-index: 1; left: 0; right: 0; bottom: 0; height: 48px; pointer-events: none; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='48'%3E%3Cpath d='M0 48V24C60 0 60 0 120 24S180 48 240 24V48Z' fill='%23FDF8F1'/%3E%3Cg fill='none' stroke-width='9'%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' pathLength='720' stroke='%23C06B86'/%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' pathLength='720' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-x center top; }
.ph :deep(.ph-chip) { display: inline-block; padding: 7px 14px; border-radius: 999px; background: #fff; font-size: 14px; font-weight: 800; color: #A94F6D; }
.ph :deep(h1) { margin: 16px 0 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(36px, 5.6vw, 60px); line-height: 1.03; letter-spacing: -.03em; color: #4A443D; text-wrap: balance; }
.ph :deep(.ph-in p) { margin: 14px 0 0; font-size: 19px; line-height: 1.55; color: #57494c; }
.ph :deep(.art-hero) { max-width: 676px; margin: 0 auto; }
.ph :deep(.art-hero h1) { margin: 14px 0 18px; font-size: clamp(32px, 5vw, 48px); line-height: 1.07; overflow-wrap: anywhere; }
.ph :deep(.volver) { font-size: 15px; font-weight: 800; color: #6b4a2c; }
/* Lo que se asoma sale de atrás de la hebra, y la hebra corre un poquito. */
@media (prefers-reduced-motion: no-preference) {
  .ph > :deep(img), .ph > :deep(:not(.ph-in, .ph-hilo) > img) { animation: ph-asoma .75s cubic-bezier(.3, 1.35, .5, 1) .2s backwards; }
  .ph > :deep(:not(.ph-in, .ph-hilo) > img:nth-child(2)) { animation-delay: .3s; }
  .ph > :deep(:not(.ph-in, .ph-hilo) > img:nth-child(3)) { animation-delay: .4s; }
  .ph > :deep(:not(.ph-in, .ph-hilo) > img:nth-child(4)) { animation-delay: .5s; }
  .ph-hilo { animation: ph-corre 1.3s cubic-bezier(.2, .7, .2, 1) backwards; }
}
@keyframes ph-asoma { from { translate: 0 75%; } }
@keyframes ph-corre { from { background-position-x: calc(50% - 240px); } }
</style>
