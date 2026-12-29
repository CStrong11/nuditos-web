<script setup lang="ts">
import type { Idioma } from '~/composables/useTiendaI18n'

// Marco de la tienda con el mundo visual del landing: crema fija (no depende
// del tema de la app), fuentes Baloo 2 / Nunito, navbar y footer consistentes.
useHead({
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap' },
  ],
})

// `solo-es`: páginas que solo existen en español. Elegir otro idioma ahí lleva
// a la portada en ese idioma.
const props = defineProps<{ soloEs?: boolean }>()
const { idioma } = useTiendaI18n(props.soloEs ? 'es' : undefined)
const { elegir, elegido } = useElegirIdioma()
function cambiar(nuevo: Idioma) {
  elegir(nuevo)
  if (props.soloEs && nuevo !== 'es') navigateTo(`/${nuevo}`)
}
// Quien eligió idioma en la portada antes de que existiera la cookie.
onMounted(() => {
  const guardado = elegido()
  if (!props.soloEs && guardado && guardado !== idioma.value) elegir(guardado)
})
</script>

<template>
  <div class="tienda">
    <AvisoIdioma v-if="!soloEs" :idioma="idioma" @cambiar="cambiar" />
    <NavPublico :idioma="idioma" @cambiar="cambiar" />

    <main>
      <slot />
    </main>

    <footer style="background:#fff;border-top:1px solid #ECE3D6;padding:34px 22px;margin-top:40px">
      <div style="max-width:1160px;margin:0 auto;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between">
        <a href="/" style="display:flex;align-items:center;gap:10px;color:inherit">
          <img src="/logo-web.webp" alt="" style="width:38px">
          <span style="font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:20px;color:#C06B86">nuditoscol</span>
        </a>
        <nav style="display:flex;flex-wrap:wrap;gap:20px;font-size:14px;font-weight:600;color:#7d7368">
          <NuxtLink v-if="idioma === 'es'" to="/catalogo">Catálogo</NuxtLink>
          <NuxtLink v-if="idioma === 'es'" to="/calculadora-precio-amigurumi">Calculadora</NuxtLink>
          <NuxtLink v-if="idioma === 'es'" to="/guias">Guías</NuxtLink>
          <NuxtLink v-if="idioma === 'es'" to="/blog">Blog</NuxtLink>
          <NuxtLink v-if="idioma === 'es'" to="/sobre-nosotros">Sobre nosotros</NuxtLink>
          <NuxtLink to="/terminos">Términos</NuxtLink>
          <NuxtLink to="/privacidad">Privacidad</NuxtLink>
          <NuxtLink to="/reembolsos">Reembolsos</NuxtLink>
          <NuxtLink to="/ayuda">Ayuda</NuxtLink>
        </nav>
        <p style="margin:0;font-size:13px;color:#A69C90">© 2026 NuditosCol</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.tienda {
  min-height: 100vh;
  background: linear-gradient(180deg, #FDF8F1 0%, #FBF6EE 55%, #F9EFE6 100%);
  font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #4A443D;
}
.tienda :deep(a) { text-decoration: none; }
.tienda :deep(.t-link:hover) { color: #C06B86; }
</style>
