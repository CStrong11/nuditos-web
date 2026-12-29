<script setup lang="ts">
// Tarjetas de lectura (guías, artículos, calculadora), cada una con un color de la marca.
export interface TarjetaColor { a: string, titulo: string, emoji?: string, texto?: string, pie?: string }
withDefaults(defineProps<{ items: TarjetaColor[], nivel?: 'h2' | 'h3' }>(), { nivel: 'h3' })
</script>

<template>
  <div class="tc" data-entra="hijos">
    <NuxtLink v-for="i in items" :key="i.a" :to="i.a">
      <span v-if="i.emoji" class="tc-emoji" aria-hidden="true">{{ i.emoji }}</span>
      <component :is="nivel">{{ i.titulo }}</component>
      <p v-if="i.texto">{{ i.texto }}</p>
      <span v-if="i.pie" class="tc-pie">{{ i.pie }}</span>
    </NuxtLink>
  </div>
</template>

<style scoped>
.tc { display: grid; gap: 18px; }
@media (min-width: 700px) { .tc { grid-template-columns: 1fr 1fr; } }
.tc a { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; padding: 22px 24px 24px; border-radius: 28px; background: #F6D7E0; color: #5b5047; transition: transform .18s ease; }
.tc a:nth-child(4n + 2) { background: #DCEDD8; }
.tc a:nth-child(4n + 3) { background: #D6E6F2; }
.tc a:nth-child(4n) { background: #FBE9C9; }
.tc a:hover { transform: translateY(-3px); }
.tc a:focus-visible { outline: 3px solid #C06B86; outline-offset: 3px; }
.tc-emoji { display: grid; place-items: center; width: 56px; height: 56px; margin-bottom: 14px; border-radius: 18px; background: #fff; font-size: 28px; }
.tc h2, .tc h3 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 22px; line-height: 1.2; color: #4A443D; overflow-wrap: anywhere; }
.tc p { margin: 8px 0 0; font-size: 16px; line-height: 1.55; }
/* Puntada bajo el enlace, igual que en el navbar. */
.tc-pie { margin-top: 14px; padding-bottom: 3px; border-bottom: 2.5px dashed #C06B86; font-size: 14px; font-weight: 800; color: #7E3F55; }
@media (prefers-reduced-motion: reduce) { .tc a { transition: none; } }
</style>
