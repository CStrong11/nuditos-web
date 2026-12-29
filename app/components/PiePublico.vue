<script setup lang="ts">
// Pie único de todo el sitio público. Las opciones salen de menuPublico, igual
// que en el navbar.
import type { Idioma } from '~/composables/useTiendaI18n'

const props = defineProps<{ idioma: Idioma }>()

const TEXTOS = {
  es: { frase: 'Inventario de hilos, insumos y costos reales para tejedoras. Tus datos viajan contigo entre el teléfono y el computador.', tejidos: 'Para tejer y regalar', marca: 'NuditosCol', nosotros: 'Sobre nosotros', ayuda: 'Centro de ayuda', soporte: 'Escribir a soporte', terminos: 'Términos', privacidad: 'Privacidad', reembolsos: 'Reembolsos', copia: 'Hecho con hilo y cariño en Montería, Colombia' },
  en: { frase: 'Yarn, supplies and real costs for makers. Your data travels with you between your phone and your computer.', tejidos: 'To make and to give', marca: 'NuditosCol', nosotros: 'About us', ayuda: 'Help center', soporte: 'Contact support', terminos: 'Terms', privacidad: 'Privacy', reembolsos: 'Refunds', copia: 'Made with yarn and love in Montería, Colombia' },
  pt: { frase: 'Estoque de fios, insumos e custos reais para artesãs. Seus dados viajam com você entre o celular e o computador.', tejidos: 'Para fazer e presentear', marca: 'NuditosCol', nosotros: 'Sobre nós', ayuda: 'Central de ajuda', soporte: 'Falar com o suporte', terminos: 'Termos', privacidad: 'Privacidade', reembolsos: 'Reembolsos', copia: 'Feito com fio e carinho em Montería, Colômbia' },
  fr: { frase: 'Stock de fils, fournitures et coûts réels pour les créatrices. Vos données vous suivent entre le téléphone et l’ordinateur.', tejidos: 'À crocheter et à offrir', marca: 'NuditosCol', nosotros: 'Qui sommes-nous', ayuda: 'Centre d’aide', soporte: 'Contacter le support', terminos: 'Conditions', privacidad: 'Confidentialité', reembolsos: 'Remboursements', copia: 'Fait avec du fil et de l’amour à Montería, Colombie' },
}
const t = computed(() => TEXTOS[props.idioma])
// Patrones y Catálogo van sueltos en el navbar; aquí comparten columna.
const columnas = computed(() => {
  const [app, patrones, catalogo, recursos] = menuPublico(props.idioma)
  return [app!, { id: 'tejidos', texto: t.value.tejidos, enlaces: [...patrones!.enlaces, ...catalogo!.enlaces] }, recursos!]
})
</script>

<template>
  <footer class="pie">
    <div class="pie-hilo" aria-hidden="true" />
    <img src="/nosotros/gatito.webp" alt="" class="pie-gato" data-entra width="560" height="556" loading="lazy">
    <div class="pie-in">
      <div class="pie-marca">
        <NuxtLink :to="inicioPublico(idioma)" class="pie-logo"><span><img src="/logo-web.webp" alt="" width="44" loading="lazy"></span>nuditoscol</NuxtLink>
        <p>{{ t.frase }}</p>
        <a :href="INSTAGRAM" target="_blank" rel="noopener me" class="pie-insta">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" /></svg>
          @nuditos.col_
        </a>
      </div>
      <nav :aria-label="t.marca">
        <div v-for="g in columnas" :key="g.id">
          <p>{{ g.texto }}</p>
          <template v-for="e in g.enlaces" :key="e.a">
            <NuxtLink v-if="e.seccion" :to="e.a">{{ e.texto }}</NuxtLink>
            <NuxtLink v-else :to="e.a" :hreflang="e.soloEs ? 'es' : undefined">{{ e.texto }}<small v-if="e.soloEs && idioma !== 'es'">ES</small></NuxtLink>
          </template>
        </div>
        <div>
          <p>{{ t.marca }}</p>
          <NuxtLink to="/sobre-nosotros" :hreflang="idioma === 'es' ? undefined : 'es'">{{ t.nosotros }}<small v-if="idioma !== 'es'">ES</small></NuxtLink>
          <NuxtLink to="/ayuda">{{ t.ayuda }}</NuxtLink>
          <a href="mailto:cristianvabusiness@gmail.com?subject=Ayuda%20con%20NuditosCol">{{ t.soporte }}</a>
        </div>
      </nav>
    </div>
    <div class="pie-fin">
      <span>© 2026 NuditosCol · {{ t.copia }}</span>
      <span class="pie-legal">
        <NuxtLink to="/terminos">{{ t.terminos }}</NuxtLink>
        <NuxtLink to="/privacidad">{{ t.privacidad }}</NuxtLink>
        <NuxtLink to="/reembolsos">{{ t.reembolsos }}</NuxtLink>
      </span>
    </div>
  </footer>
</template>

<style scoped>
/* El margen de arriba deja sitio al gatito, que se acuesta sobre la hebra. */
.pie { position: relative; margin-top: 150px; background: #4E7A4A; font-family: Nunito, ui-rounded, system-ui, sans-serif; font-size: 15px; line-height: 1.6; color: #EAF3E7; }
.pie p { margin: 0; }
.pie a { color: inherit; text-decoration: none; }
.pie-hilo { position: absolute; left: 0; right: 0; bottom: calc(100% - 1px); height: 30px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='30'%3E%3Cpath d='M0 30V15C50 -1 50 -1 100 15S150 31 200 15V30Z' fill='%234E7A4A'/%3E%3Cg fill='none' stroke-width='7'%3E%3Cpath d='M-200 15C-150 -1 -150 -1 -100 15S-50 31 0 15S50 -1 100 15S150 31 200 15S250 -1 300 15S350 31 400 15' pathLength='600' stroke='%23C06B86'/%3E%3Cpath d='M-200 15C-150 -1 -150 -1 -100 15S-50 31 0 15S50 -1 100 15S150 31 200 15S250 -1 300 15S350 31 400 15' pathLength='600' stroke='%23F0BFCD' stroke-dasharray='3 5'/%3E%3C/g%3E%3C/svg%3E") repeat-x center top; }
.pie-gato { position: absolute; right: max(26px, calc(50% - 540px)); top: -128px; width: 150px; height: auto; pointer-events: none; }
.pie-in { display: grid; gap: 34px; max-width: 1160px; margin: 0 auto; padding: 48px 22px 34px; }
.pie-logo { display: inline-flex; align-items: center; gap: 12px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 28px; letter-spacing: -.02em; }
.pie .pie-logo { color: #fff; }
.pie-logo span { display: grid; place-items: center; width: 58px; height: 58px; border-radius: 50%; background: #FDF8F1; }
.pie-marca p { margin-top: 14px; max-width: 26em; }
.pie-insta { display: inline-flex; align-items: center; gap: 8px; margin-top: 16px; padding: 9px 16px; border-radius: 14px; background: #F6D7E0; font-weight: 800; }
.pie .pie-insta { color: #7E3F55; }
.pie nav { display: grid; grid-template-columns: 1fr 1fr; gap: 26px 20px; }
.pie nav p { margin-bottom: 6px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 18px; line-height: 1.25; color: #fff; }
.pie nav a { display: block; width: fit-content; padding: 5px 0; font-weight: 600; }
.pie nav a:hover, .pie-legal a:hover { text-decoration: underline; text-decoration-style: dashed; text-decoration-color: #F6B9CB; text-decoration-thickness: 2px; text-underline-offset: 5px; }
.pie small { margin-left: 5px; font-size: 10px; font-weight: 800; vertical-align: super; }
.pie-fin { display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; width: calc(100% - 44px); max-width: 1116px; margin: 0 auto; padding: 18px 0 28px; border-top: 2px dashed rgba(255, 255, 255, .28); font-size: 14px; }
.pie-legal { display: flex; flex-wrap: wrap; gap: 4px 20px; }
.pie a:focus-visible { outline: 3px solid #F6D7E0; outline-offset: 3px; border-radius: 6px; }
@media (min-width: 640px) { .pie nav { grid-template-columns: repeat(4, auto); justify-content: space-between; } }
@media (min-width: 1000px) { .pie-in { grid-template-columns: 300px 1fr; gap: 70px; } }
@media (max-width: 639px) { .pie { margin-top: 120px; } .pie-gato { right: 18px; top: -100px; width: 118px; } }
</style>
