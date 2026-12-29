<script setup lang="ts">
// Moneda dorada de LanaCoins: un ovillo de lana en relieve sobre oro.
withDefaults(defineProps<{ size?: number | string }>(), { size: 20 })
// id estable (SSR = cliente) para que los gradientes/clips no choquen.
const uid = useId()
</script>

<template>
  <svg
    :width="size" :height="size" viewBox="0 0 48 48"
    xmlns="http://www.w3.org/2000/svg" class="inline-block align-[-0.18em]" aria-hidden="true"
  >
    <defs>
      <radialGradient :id="`cara-${uid}`" cx="38%" cy="30%" r="78%">
        <stop offset="0%" stop-color="#FDEBA8" />
        <stop offset="52%" stop-color="#F3C84E" />
        <stop offset="100%" stop-color="#D4941B" />
      </radialGradient>
      <radialGradient :id="`bola-${uid}`" cx="40%" cy="32%" r="80%">
        <stop offset="0%" stop-color="#FBDC7E" />
        <stop offset="100%" stop-color="#E0A52A" />
      </radialGradient>
      <clipPath :id="`bola-clip-${uid}`"><circle cx="24" cy="24" r="10" /></clipPath>
    </defs>

    <!-- Canto de la moneda -->
    <circle cx="24" cy="24" r="22.5" fill="#B9790F" />
    <circle cx="24" cy="24" r="21" :fill="`url(#cara-${uid})`" />
    <!-- Anillo interior grabado -->
    <circle cx="24" cy="24" r="17" fill="none" stroke="#E8B23E" stroke-width="1.4" opacity="0.7" />
    <!-- Brillo superior -->
    <ellipse cx="18" cy="14" rx="9" ry="4.5" fill="#FFF4CE" opacity="0.5" />

    <!-- Ovillo de lana en relieve -->
    <circle cx="24" cy="24" r="10" :fill="`url(#bola-${uid})`" stroke="#B9790F" stroke-width="1.3" />
    <g :clip-path="`url(#bola-clip-${uid})`" fill="none" stroke="#B9790F" stroke-width="1.5" stroke-linecap="round" opacity="0.85">
      <path d="M14 22 Q24 27 33 18" />
      <path d="M13 27 Q24 31 31 24" />
      <path d="M19 14 Q22 25 29 33" />
      <path d="M26 13 Q28 25 25 34" />
    </g>
  </svg>
</template>
