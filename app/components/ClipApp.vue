<script setup lang="ts">
// Clip corto de la app en uso: hace lo de un GIF, pero más nítido y liviano.
// Solo corre mientras se ve; si la persona pidió menos movimiento o ahorro de
// datos, espera a que toque el botón.
defineProps<{ clip: string, texto: string, pausar: string, reproducir: string }>()
const video = ref<HTMLVideoElement | null>(null)
const corriendo = ref(false)
let aMano = false
let observador: IntersectionObserver | null = null

const correr = () => video.value?.play().catch(() => {})
function alternar() {
  aMano = true
  if (corriendo.value) video.value?.pause()
  else correr()
}
onMounted(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator as any).connection?.saveData
  let pausadoPorSalir = false
  observador = new IntersectionObserver(([e]) => {
    if (!e) return
    if (!e.isIntersecting) {
      pausadoPorSalir = corriendo.value
      video.value?.pause()
    }
    else if (pausadoPorSalir || (!aMano && !quieto)) correr()
  }, { threshold: 0.3 })
  if (video.value) observador.observe(video.value)
})
onBeforeUnmount(() => observador?.disconnect())
</script>

<template>
  <div class="clip">
    <video
      ref="video" :src="`/clips/${clip}.mp4`" :poster="`/clips/${clip}.jpg`" :aria-label="texto" role="img" width="564" height="1220"
      muted loop playsinline disablepictureinpicture preload="none" @play="corriendo = true" @pause="corriendo = false"
    />
    <button type="button" :aria-label="corriendo ? pausar : reproducir" :class="{ quieto: !corriendo }" @click="alternar">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path :d="corriendo ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M8 4.8v14.4L19.5 12z'" /></svg>
    </button>
  </div>
</template>

<style scoped>
.clip { position: relative; }
video { display: block; width: 100%; height: auto; }
/* 44 px para tocar, con un círculo más pequeño a la vista. */
button { position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; padding: 0; border: 0; background: none; color: #fff; display: grid; place-items: center; }
button::before { content: ''; position: absolute; inset: 8px; border-radius: 50%; background: rgba(47, 42, 37, .62); }
svg { position: relative; }
button:focus-visible { outline: 3px solid #C06B86; outline-offset: -4px; border-radius: 50%; }
@media (hover: hover) { button { opacity: 0; transition: opacity .2s; } .clip:hover button, button:focus-visible, button.quieto { opacity: 1; } }
</style>
