<script setup lang="ts">
// Navbar única de todo el sitio público (landing, tienda, catálogo, calculadora, guías).
// Las opciones son SIEMPRE las mismas (app/utils/menuPublico.ts, que también usa
// el pie); si falta espacio pasan completas al menú. A la vista van pocas.
import type { Idioma } from '~/composables/useTiendaI18n'

const props = defineProps<{ idioma: Idioma }>()
const emit = defineEmits<{ cambiar: [idioma: Idioma] }>()

const TEXTOS = {
  es: { entrar: 'Entrar', probar: 'Probar gratis', menu: 'Menú', idioma: 'Idioma' },
  en: { entrar: 'Log in', probar: 'Try it free', menu: 'Menu', idioma: 'Language' },
  pt: { entrar: 'Entrar', probar: 'Testar grátis', menu: 'Menu', idioma: 'Idioma' },
  fr: { entrar: 'Se connecter', probar: 'Essai gratuit', menu: 'Menu', idioma: 'Langue' },
}
const t = computed(() => TEXTOS[props.idioma])
const inicio = computed(() => inicioPublico(props.idioma))
const grupos = computed(() => menuPublico(props.idioma))

const route = useRoute()
const activo = (a: string) => route.path === a || route.path.startsWith(`${a}/`)

const reqUrl = useRequestURL()
const login = (reqUrl.hostname.endsWith('nuditoscol.com') ? 'https://app.nuditoscol.com' : '') + '/login'

const abierto = ref(false) // menú del celular

// Desplegables: se abren al pasar el mouse, con clic, toque o teclado.
const desplegado = ref<string | null>(null)
const nav = ref<HTMLElement | null>(null)
let conMouse = false
function pasar(e: PointerEvent, id: string | null) {
  if (e.pointerType !== 'mouse') return
  conMouse = !!id
  desplegado.value = id
}
function alternar(id: string) {
  // Con el mouse ya se abrió al pasar por encima: el clic no debe cerrarlo.
  desplegado.value = desplegado.value === id && !conMouse ? null : id
}
function fuera(e: Event) {
  if (!nav.value?.contains(e.target as Node)) desplegado.value = null
}
onMounted(() => document.addEventListener('pointerdown', fuera))
onBeforeUnmount(() => document.removeEventListener('pointerdown', fuera))
</script>

<template>
  <header class="np">
    <div class="np-barra">
      <NuxtLink :to="inicio" class="np-logo"><img src="/logo-web.webp" alt="" width="46"><span>nuditoscol</span></NuxtLink>

      <nav ref="nav" class="np-enlaces np-ancho" @keydown.esc="desplegado = null" @focusout="$event.relatedTarget && fuera({ target: $event.relatedTarget } as any)">
        <template v-for="g in grupos" :key="g.id">
          <NuxtLink v-if="g.enlaces.length === 1" :to="g.enlaces[0]!.a" class="np-op" :class="{ 'np-activo': activo(g.enlaces[0]!.a) }" :hreflang="g.enlaces[0]!.soloEs ? 'es' : undefined">{{ g.texto }}<small v-if="g.enlaces[0]!.soloEs && idioma !== 'es'">ES</small></NuxtLink>
          <div v-else class="np-grupo" :class="`np-${g.id}`" @pointerenter="pasar($event, g.id)" @pointerleave="pasar($event, null)">
            <button type="button" class="np-op" :class="{ 'np-activo': g.enlaces.some(e => activo(e.a)) }" :aria-expanded="desplegado === g.id" @click="alternar(g.id)">
              {{ g.texto }}
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
            </button>
            <div class="np-lista" :class="{ 'np-ver': desplegado === g.id }">
              <div>
                <template v-for="e in g.enlaces" :key="e.a">
                  <NuxtLink v-if="e.seccion" :to="e.a" @click="desplegado = null"><i aria-hidden="true">{{ e.icono }}</i><span>{{ e.texto }}<em>{{ e.frase }}</em></span></NuxtLink>
                  <NuxtLink v-else :to="e.a" :class="{ 'np-activo': activo(e.a) }" :hreflang="e.soloEs ? 'es' : undefined" @click="desplegado = null"><i aria-hidden="true">{{ e.icono }}</i><span>{{ e.texto }}<small v-if="e.soloEs && idioma !== 'es'">ES</small><em>{{ e.frase }}</em></span></NuxtLink>
                </template>
              </div>
            </div>
          </div>
        </template>
      </nav>

      <div class="np-acciones">
        <select :value="idioma" :aria-label="t.idioma" @change="emit('cambiar', ($event.target as HTMLSelectElement).value as Idioma)">
          <option v-for="i in ['es', 'en', 'pt', 'fr']" :key="i" :value="i" :selected="i === idioma">{{ i.toUpperCase() }}</option>
        </select>
        <NuxtLink :to="login" class="np-entrar np-ancho">{{ t.entrar }}</NuxtLink>
        <NuxtLink :to="login" class="np-btn np-btn-lleno np-ancho">{{ t.probar }}</NuxtLink>
        <button type="button" class="np-menu np-angosto" :aria-label="t.menu" :aria-expanded="abierto" @click="abierto = !abierto">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A443D" stroke-width="2.2" stroke-linecap="round"><path :d="abierto ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'" /></svg>
        </button>
      </div>
    </div>

    <div v-if="abierto" class="np-panel np-angosto">
      <nav>
        <div v-for="g in grupos" :key="g.id" class="np-bloque">
          <p v-if="g.enlaces.length > 1">{{ g.texto }}</p>
          <template v-for="e in g.enlaces" :key="e.a">
            <NuxtLink v-if="e.seccion" :to="e.a" @click="abierto = false"><i aria-hidden="true">{{ e.icono }}</i><span>{{ e.texto }}<em>{{ e.frase }}</em></span></NuxtLink>
            <NuxtLink v-else :to="e.a" :class="{ 'np-activo': activo(e.a) }" :hreflang="e.soloEs ? 'es' : undefined" @click="abierto = false"><i aria-hidden="true">{{ e.icono }}</i><span>{{ e.texto }}<small v-if="e.soloEs && idioma !== 'es'">ES</small><em>{{ e.frase }}</em></span></NuxtLink>
          </template>
        </div>
      </nav>
      <NuxtLink :to="login" class="np-btn">{{ t.entrar }}</NuxtLink>
      <NuxtLink :to="login" class="np-btn np-btn-lleno">{{ t.probar }}</NuxtLink>
    </div>
  </header>
</template>

<style scoped>
.np { position: sticky; top: 0; z-index: 90; background: #fff; color: #4A443D; -webkit-font-smoothing: antialiased; }
/* El borde de abajo es una hebra de hilo. */
.np::after { content: ''; position: absolute; left: 0; right: 0; top: calc(100% - 1px); height: 16px; pointer-events: none; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='16'%3E%3Cpath d='M0 0V7C30 -1 30 -1 60 7S90 15 120 7V0Z' fill='%23fff'/%3E%3Cg fill='none' stroke-width='4.5'%3E%3Cpath d='M-120 7C-90 -1 -90 -1 -60 7S-30 15 0 7S30 -1 60 7S90 15 120 7S150 -1 180 7S210 15 240 7' pathLength='360' stroke='%23C06B86'/%3E%3Cpath d='M-120 7C-90 -1 -90 -1 -60 7S-30 15 0 7S30 -1 60 7S90 15 120 7S150 -1 180 7S210 15 240 7' pathLength='360' stroke='%23F0BFCD' stroke-dasharray='2 4'/%3E%3C/g%3E%3C/svg%3E") repeat-x center top; }
.np a { text-decoration: none; color: inherit; white-space: nowrap; }
/* La landing pone su aguja de tejer con --np-cursor. */
.np a, .np button, .np select { cursor: var(--np-cursor, pointer); }
.np-barra { max-width: 1160px; margin: 0 auto; padding: 12px 22px; display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.np-logo { display: flex; align-items: center; gap: 10px; }
.np-logo img { transition: transform .3s ease; }
.np-logo:hover img { transform: rotate(-10deg) scale(1.06); }
.np .np-logo span { font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 26px; letter-spacing: -.02em; color: #C06B86; }
.np-enlaces { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 700; }
.np-op { position: relative; display: inline-flex; align-items: center; gap: 6px; padding: 9px 13px; border: 0; border-radius: 12px; background: none; font: inherit; color: inherit; white-space: nowrap; transition: color .18s ease; }
.np-op svg { transition: transform .18s ease; }
.np-op[aria-expanded="true"] svg { transform: rotate(180deg); }
.np-op:hover, .np-op[aria-expanded="true"], .np .np-activo { color: #C06B86; }
/* Puntada: se cose al pasar el mouse y queda puesta en la página actual. */
.np-op::after { content: ''; position: absolute; left: 13px; right: 13px; bottom: 3px; height: 4px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='4'%3E%3Cpath d='M2.5 2H8.5' stroke='%23C06B86' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") repeat-x left center; clip-path: inset(0 100% 0 0); transition: clip-path .28s ease; }
.np-op:hover::after, .np-op[aria-expanded="true"]::after, .np-op.np-activo::after { clip-path: inset(0); }
.np-op small { align-self: flex-start; margin-left: -3px; }
.np-grupo { position: relative; }
/* El relleno de arriba une el botón con la lista: el mouse no la pierde. */
.np-lista { position: absolute; z-index: 1; top: 100%; left: 0; padding-top: 30px; visibility: hidden; opacity: 0; transform: translateY(-4px); transition: opacity .15s ease, transform .15s ease, visibility .15s; }
.np-ver { visibility: visible; opacity: 1; transform: none; }
.np-lista > div { min-width: 290px; padding: 10px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; box-shadow: 0 18px 36px -20px rgba(74,68,61,.5); }
.np-lista a, .np-panel nav a { display: flex; align-items: center; gap: 12px; border-radius: 16px; font-weight: 800; transition: background .15s ease, color .15s ease; }
.np-lista a { padding: 9px 12px 9px 9px; }
.np-lista a:hover { background: #FBF1EA; color: #C06B86; }
.np i { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; background: #F6D7E0; font-style: normal; font-size: 21px; }
.np a:nth-of-type(2) i { background: #DCEDD8; }
.np a:nth-of-type(3) i { background: #D6E6F2; }
.np em { display: block; font-style: normal; font-weight: 600; font-size: 13.5px; line-height: 1.35; color: #7d7368; }
@media (prefers-reduced-motion: reduce) { .np-lista, .np-op svg, .np-op::after, .np-logo img, .np-btn { transition: none; } }
/* Catálogo va solo en su bloque: su ícono toma otro color. */
.np-bloque:nth-child(3) i { background: #FBE9C9; }
.np small { margin-left: 4px; font-size: 10px; font-weight: 800; color: #9A9085; vertical-align: super; }
.np-acciones { display: flex; align-items: center; gap: 10px; }
.np select { padding: 8px 28px 8px 12px; border-radius: 12px; border: 1.5px solid #ECE3D6; font-size: 13px; font-weight: 700; color: #4A443D; appearance: none; -webkit-appearance: none; background: #fff url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239A9085' stroke-width='3' stroke-linecap='round'><path d='M6 9l6 6 6-6'/></svg>") no-repeat right 10px center; }
.np-entrar { padding: 9px 10px; font-size: 15px; font-weight: 700; transition: color .18s ease; }
.np-entrar:hover { color: #C06B86; }
.np-btn { padding: 9px 16px; border-radius: 14px; border: 1.5px solid #ECE3D6; background: #fff; font-size: 14px; font-weight: 700; text-align: center; transition: transform .25s ease, border-color .25s ease; }
.np-btn:hover { transform: translateY(-2px); border-color: #C06B86; }
.np .np-btn-lleno { background: #C06B86; border-color: #C06B86; color: #fff; font-weight: 800; box-shadow: 0 3px 0 #964962; }
.np .np-menu { display: flex; align-items: center; justify-content: center; width: 44px; height: 40px; border-radius: 12px; border: 1.5px solid #ECE3D6; background: #fff; }
.np-panel { max-height: calc(100dvh - 64px); overflow-y: auto; border-top: 1px solid #ECE3D6; background: #fff; padding: 10px 22px 22px; }
.np-panel nav { margin-bottom: 14px; padding-bottom: 8px; border-bottom: 1px solid #ECE3D6; }
.np-bloque p { margin: 12px 4px 2px; font-size: 13px; font-weight: 800; color: #857a6d; }
.np-panel nav a { padding: 6px 4px; font-size: 16px; }
.np-panel .np-btn { display: block; padding: 12px; font-size: 15px; }
.np-panel .np-btn + .np-btn { margin-top: 10px; }
@media (max-width: 979px) { .np .np-ancho { display: none; } }
@media (min-width: 980px) { .np .np-angosto { display: none; } }
</style>
