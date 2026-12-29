<script setup lang="ts">
// Navbar única de todo el sitio público (landing, tienda, catálogo, calculadora, guías).
// Las opciones son SIEMPRE las mismas, en el mismo orden y en todos los idiomas;
// si falta espacio pasan completas al menú. Para agregar una, se agrega aquí.
import type { Idioma } from '~/composables/useTiendaI18n'

const props = defineProps<{ idioma: Idioma }>()
const emit = defineEmits<{ cambiar: [idioma: Idioma] }>()

const TEXTOS = {
  es: { funciones: 'Funciones', instalar: 'Instalar', precios: 'Precios', patrones: 'Patrones', catalogo: 'Catálogo', calculadora: 'Calculadora', guias: 'Guías', entrar: 'Entrar', probar: 'Probar gratis', menu: 'Menú', idioma: 'Idioma' },
  en: { funciones: 'Features', instalar: 'Install', precios: 'Pricing', patrones: 'Patterns', catalogo: 'Catalog', calculadora: 'Calculator', guias: 'Guides', entrar: 'Log in', probar: 'Try it free', menu: 'Menu', idioma: 'Language' },
  pt: { funciones: 'Recursos', instalar: 'Instalar', precios: 'Preços', patrones: 'Padrões', catalogo: 'Catálogo', calculadora: 'Calculadora', guias: 'Guias', entrar: 'Entrar', probar: 'Testar grátis', menu: 'Menu', idioma: 'Idioma' },
  fr: { funciones: 'Fonctionnalités', instalar: 'Installer', precios: 'Tarifs', patrones: 'Patrons', catalogo: 'Catalogue', calculadora: 'Calculatrice', guias: 'Guides', entrar: 'Se connecter', probar: 'Essai gratuit', menu: 'Menu', idioma: 'Langue' },
}
const t = computed(() => TEXTOS[props.idioma])
const inicio = computed(() => props.idioma === 'es' ? '/' : `/${props.idioma}`)

// `seccion`: ancla de la landing. `soloEs`: página que solo existe en español.
const enlaces = computed(() => [
  { texto: t.value.funciones, a: `${inicio.value}#funciones`, seccion: true },
  { texto: t.value.instalar, a: `${inicio.value}#instalar`, seccion: true },
  { texto: t.value.precios, a: `${inicio.value}#precios`, seccion: true },
  { texto: t.value.patrones, a: '/tienda-de-patrones' },
  { texto: t.value.catalogo, a: '/catalogo', soloEs: true },
  { texto: t.value.calculadora, a: '/calculadora-precio-amigurumi', soloEs: true },
  { texto: t.value.guias, a: '/guias', soloEs: true },
])

const route = useRoute()
const activo = (a: string) => route.path === a || route.path.startsWith(`${a}/`)

const reqUrl = useRequestURL()
const login = (reqUrl.hostname.endsWith('nuditoscol.com') ? 'https://app.nuditoscol.com' : '') + '/login'

const abierto = ref(false)
</script>

<template>
  <header class="np">
    <div class="np-barra">
      <a :href="inicio" class="np-logo"><img src="/logo-web.webp" alt="" width="46"><span>nuditos</span></a>

      <nav class="np-enlaces np-ancho">
        <template v-for="e in enlaces" :key="e.a">
          <a v-if="e.seccion" :href="e.a">{{ e.texto }}</a>
          <NuxtLink v-else :to="e.a" :class="{ 'np-activo': activo(e.a) }" :hreflang="e.soloEs ? 'es' : undefined">{{ e.texto }}<small v-if="e.soloEs && idioma !== 'es'">ES</small></NuxtLink>
        </template>
      </nav>

      <div class="np-acciones">
        <select :value="idioma" :aria-label="t.idioma" @change="emit('cambiar', ($event.target as HTMLSelectElement).value as Idioma)">
          <option v-for="i in ['es', 'en', 'pt', 'fr']" :key="i" :value="i" :selected="i === idioma">{{ i.toUpperCase() }}</option>
        </select>
        <NuxtLink :to="login" class="np-btn np-ancho">{{ t.entrar }}</NuxtLink>
        <NuxtLink :to="login" class="np-btn np-btn-lleno np-ancho">{{ t.probar }}</NuxtLink>
        <button type="button" class="np-angosto" :aria-label="t.menu" :aria-expanded="abierto" @click="abierto = !abierto">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A443D" stroke-width="2.2" stroke-linecap="round"><path :d="abierto ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'" /></svg>
        </button>
      </div>
    </div>

    <div v-if="abierto" class="np-panel np-angosto">
      <nav>
        <template v-for="e in enlaces" :key="e.a">
          <a v-if="e.seccion" :href="e.a" @click="abierto = false">{{ e.texto }}</a>
          <NuxtLink v-else :to="e.a" :class="{ 'np-activo': activo(e.a) }" :hreflang="e.soloEs ? 'es' : undefined" @click="abierto = false">{{ e.texto }}<small v-if="e.soloEs && idioma !== 'es'">ES</small></NuxtLink>
        </template>
      </nav>
      <NuxtLink :to="login" class="np-btn">{{ t.entrar }}</NuxtLink>
      <NuxtLink :to="login" class="np-btn np-btn-lleno">{{ t.probar }}</NuxtLink>
    </div>
  </header>
</template>

<style scoped>
.np { position: sticky; top: 0; z-index: 90; background: rgba(255,255,255,.82); backdrop-filter: blur(12px); border-bottom: 1px solid #ECE3D6; color: #4A443D; -webkit-font-smoothing: antialiased; }
.np a { text-decoration: none; color: inherit; white-space: nowrap; }
/* La landing pone su aguja de tejer con --np-cursor. */
.np a, .np button, .np select { cursor: var(--np-cursor, pointer); }
.np-barra { max-width: 1160px; margin: 0 auto; padding: 12px 22px; display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.np-logo { display: flex; align-items: center; gap: 10px; }
.np .np-logo span { font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 26px; letter-spacing: -.02em; color: #C06B86; }
.np-enlaces { display: flex; align-items: center; gap: 22px; font-size: 15px; font-weight: 700; }
.np-enlaces a, .np-panel nav a { transition: color .18s ease; }
.np-enlaces a:hover, .np .np-activo { color: #C06B86; }
.np small { margin-left: 4px; font-size: 10px; font-weight: 800; color: #9A9085; vertical-align: super; }
.np-acciones { display: flex; align-items: center; gap: 10px; }
.np select { padding: 8px 28px 8px 12px; border-radius: 12px; border: 1.5px solid #ECE3D6; font-size: 13px; font-weight: 700; color: #4A443D; appearance: none; -webkit-appearance: none; background: #fff url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239A9085' stroke-width='3' stroke-linecap='round'><path d='M6 9l6 6 6-6'/></svg>") no-repeat right 10px center; }
.np-btn { padding: 9px 16px; border-radius: 14px; border: 1.5px solid #ECE3D6; background: #fff; font-size: 14px; font-weight: 700; text-align: center; transition: transform .25s ease, border-color .25s ease; }
.np-btn:hover { transform: translateY(-2px); border-color: #C06B86; }
.np .np-btn-lleno { background: #C06B86; border-color: #C06B86; color: #fff; font-weight: 800; box-shadow: 0 6px 16px -6px rgba(192,107,134,.7); }
.np button { display: flex; align-items: center; justify-content: center; width: 44px; height: 40px; border-radius: 12px; border: 1.5px solid #ECE3D6; background: #fff; }
.np-panel { border-top: 1px solid #ECE3D6; background: #fff; padding: 10px 22px 18px; }
.np-panel nav { margin-bottom: 14px; padding-bottom: 6px; border-bottom: 1px solid #ECE3D6; }
.np-panel nav a { display: block; padding: 11px 4px; font-size: 16px; font-weight: 700; }
.np-panel .np-btn { display: block; padding: 12px; font-size: 15px; }
.np-panel .np-btn + .np-btn { margin-top: 10px; }
@media (max-width: 1179px) { .np .np-ancho { display: none; } }
@media (min-width: 1180px) { .np .np-angosto { display: none; } }
</style>
