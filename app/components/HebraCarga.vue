<script setup lang="ts">
// Mientras una página tarda en cargar, un ovillo rueda por arriba y va dejando
// su hebra. Si carga rápido (menos de 200 ms) no aparece.
const { progress, isLoading } = useLoadingIndicator({ duration: 2500, throttle: 200, hideDelay: 150 })
</script>

<template>
  <div class="hebra" :class="{ 'hebra-ver': isLoading }" aria-hidden="true">
    <div :style="{ width: `${progress}%` }">
      <svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="16" r="15" fill="#C06B86" /><g fill="none" stroke="#F6D7E0" stroke-width="2" stroke-linecap="round"><path d="M5 11C12 6 21 7 27 13M3 17C11 11 21 12 28 19M6 23C12 17 20 18 25 25" /><path d="M20 4C24 9 25 15 22 21" stroke="#E3A2B7" /></g></svg>
    </div>
  </div>
</template>

<style scoped>
.hebra { position: fixed; z-index: 200; top: env(safe-area-inset-top, 0); left: 0; right: 0; height: 28px; overflow: hidden; pointer-events: none; opacity: 0; transition: opacity .25s ease; }
.hebra-ver { opacity: 1; }
.hebra div { position: relative; min-width: 28px; height: 5px; background: repeating-linear-gradient(115deg, #C06B86 0 7px, #E3A2B7 7px 10px); border-radius: 0 3px 3px 0; transition: width .15s linear; }
.hebra svg { position: absolute; right: 0; top: 0; }
@media (prefers-reduced-motion: no-preference) { .hebra-ver svg { animation: rueda .8s linear infinite; } }
@keyframes rueda { to { transform: rotate(360deg); } }
</style>
