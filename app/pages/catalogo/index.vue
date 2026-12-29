<script setup lang="ts">
// Catálogo público por encargo: se cotiza aquí y se pide por WhatsApp.
definePageMeta({ layout: false })
const supabase = useSupabaseClient()

const { data: productos } = await useAsyncData('catalogo-publico', async () => {
  const { data, error } = await supabase
    .from('catalogo')
    .select('id, slug, titulo, categoria, precio, precio_desde, tiempo_estimado, fotos')
    .eq('estado', 'publicado')
    .order('destacado', { ascending: false })
    .order('creado_en', { ascending: false })
  if (faltaTabla(error)) return []
  if (error) throw error
  return (data ?? []) as FilaCatalogo[]
}, { default: () => [] as FilaCatalogo[] })

const categorias = computed(() => [...new Set(productos.value.map(p => p.categoria).filter((c): c is string => !!c))].sort())
const categoria = ref<string | null>(null)
const visibles = computed(() => categoria.value ? productos.value.filter(p => p.categoria === categoria.value) : productos.value)

useSeo(() => ({
  titulo: 'Amigurumis por encargo hechos a mano en Colombia | NuditosCol',
  descripcion: 'Elige tu amigurumi tejido a mano, cotízalo en la página y pídelo por WhatsApp. Pagas 50% para iniciar y 50% al momento de la entrega.',
  ruta: '/catalogo',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([['NuditosCol', '/'], ['Catálogo', '/catalogo']]),
      { '@type': 'ItemList', itemListElement: productos.value.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.titulo, url: `${SITIO}/catalogo/${p.slug}` })) },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <PortadaHilo color="#D6E6F2">
      <div class="hero">
        <div>
          <span class="ph-chip">Hecho a mano, por encargo</span>
          <h1>Catálogo de amigurumis</h1>
          <p>Elige el que te guste, cuéntanos cómo lo quieres y pídelo por WhatsApp.</p>
          <a href="#personalizado" class="boton">Cuéntanos tu idea</a>
        </div>
        <div class="vuelo" data-entra aria-hidden="true">
          <svg viewBox="0 0 460 300" fill="none" stroke="#C06B86" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 13"><path d="M4 262C70 296 150 262 138 196S58 128 84 186S196 218 216 118" /></svg>
          <img src="/personajes/abejita.svg" alt="" width="330" height="302">
        </div>
      </div>
    </PortadaHilo>

    <section class="cuerpo">
      <div v-if="categorias.length > 1" class="filtros">
        <button type="button" :class="{ on: !categoria }" @click="categoria = null">Todos</button>
        <button v-for="c in categorias" :key="c" type="button" :class="{ on: categoria === c }" @click="categoria = c">{{ c }}</button>
      </div>

      <div v-if="visibles.length" class="grilla" data-entra="hijos">
        <NuxtLink v-for="(p, i) in visibles" :key="p.id" :to="`/catalogo/${p.slug}`" class="carta">
          <div class="foto">
            <FotoLiviana v-if="p.fotos[0]" bucket="catalogo" :path="p.fotos[0]" :alt="`${p.titulo}, tejido a mano`" :prioridad="i < 2" tamanos="(min-width: 1160px) 360px, (min-width: 760px) 31vw, 46vw" />
            <span v-else>🧸</span>
          </div>
          <div class="texto">
            <h2>{{ p.titulo }}</h2>
            <strong>{{ precioCatalogo(p) }}</strong>
            <small v-if="p.tiempo_estimado">⏱ {{ p.tiempo_estimado }}</small>
          </div>
        </NuxtLink>
      </div>
      <div v-else class="vacio" data-entra>
        <img src="/personajes/pinguino-azul.svg" alt="" width="340" height="268" loading="lazy">
        <div>
          <h2>Estamos preparando las fotos</h2>
          <p>Mientras tanto, cuéntanos qué te gustaría y te lo cotizamos.</p>
        </div>
      </div>
    </section>

    <section class="cuerpo pasos">
      <h2 data-entra>¿Cómo funciona?</h2>
      <ol data-entra="hijos">
        <li><b>Cotiza y pide.</b> Eliges la cantidad y los detalles, y tu pedido llega por WhatsApp ya escrito.</li>
        <li><b>Paga el 50% para iniciar.</b> Maira te confirma el precio y el tiempo de entrega, y empieza a tejer.</li>
        <li><b>Paga el otro 50% al momento de la entrega.</b> Cuando tu pedido esté listo.</li>
      </ol>
    </section>

    <section id="personalizado" class="cuerpo medida" data-entra="hijos">
      <div>
        <h2>¿No ves lo que buscas?</h2>
        <p>Tu mascota, un personaje propio o un regalo especial. Descríbelo y te lo cotizamos. Si tienes una foto, envíala después en el chat.</p>
      </div>
      <PedidoWhatsapp />
    </section>
  </TiendaShell>
</template>

<style scoped>
h2 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; color: #4A443D; }
.hero { display: grid; gap: 26px; }
.boton { display: inline-block; margin-top: 22px; padding: 14px 24px; border-radius: 16px; background: #A94F6D; box-shadow: 0 4px 0 #7E3F55; font-size: 17px; font-weight: 800; color: #fff; transition: transform .15s ease, box-shadow .15s ease; }
.boton:hover { transform: translateY(2px); box-shadow: 0 2px 0 #7E3F55; }
.vuelo { position: relative; width: min(330px, 88%); margin: 0 auto; aspect-ratio: 460 / 330; }
.vuelo svg { position: absolute; left: 0; bottom: 0; width: 100%; }
.vuelo img { position: absolute; right: 0; top: 0; width: 53%; height: auto; animation: vuela 4.5s ease-in-out infinite; }
@keyframes vuela { 0%, 100% { transform: rotate(-3deg); } 50% { transform: translateY(-9px) rotate(-7deg); } }
@media (prefers-reduced-motion: reduce) { .vuelo img { animation: none; transform: rotate(-4deg); } .boton { transition: none; } }
@media (min-width: 860px) { .hero { grid-template-columns: 1.15fr 1fr; gap: 40px; align-items: center; } .vuelo { width: 460px; max-width: 100%; } }
.cuerpo { max-width: 1160px; margin: 0 auto; padding: 26px 22px clamp(30px, 4vw, 48px); }
.cuerpo > h2, .medida h2 { font-size: clamp(26px, 3.4vw, 36px); line-height: 1.12; }
.filtros { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; justify-content: center; }
.filtros button { padding: 10px 16px; border-radius: 14px; border: 1.5px solid #ECE3D6; background: #fff; font-size: 14px; font-weight: 700; color: #7d7368; cursor: pointer; }
.filtros .on { border-color: #C06B86; background: #F6D7E0; color: #A34F6B; }
.grilla { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (min-width: 760px) { .grilla { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; } }
.carta { display: block; border-radius: 22px; overflow: hidden; background: #fff; border: 1px solid #ECE3D6; transition: transform .18s ease, border-color .18s ease; }
.carta:hover { transform: translateY(-3px); border-color: #F0C9D6; }
.foto { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; background: #F9EFE6; font-size: 48px; }
.foto img { width: 100%; height: 100%; object-fit: cover; }
.texto { display: grid; gap: 4px; padding: 14px 16px 16px; }
.texto h2 { font: 800 17px/1.25 Nunito, sans-serif; overflow-wrap: anywhere; }
.texto strong { font-size: 18px; color: #A94F6D; }
.texto small { font-size: 13px; font-weight: 600; color: #7d7368; }
.vacio { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 30px; padding: 30px 22px; border-radius: 28px; background: #F6D7E0; }
@media (max-width: 599px) { .vacio { text-align: center; } }
.vacio img { width: 170px; height: auto; }
.vacio h2 { font-size: 26px; line-height: 1.15; }
.vacio p { margin: 6px 0 0; font-size: 17px; line-height: 1.5; color: #5f4a50; }
/* Los tres pasos van ensartados en la misma hebra. */
.pasos ol { position: relative; display: grid; gap: 26px; margin: 24px 0 0; padding: 0; list-style: none; counter-reset: n; }
.pasos ol::before { content: ''; position: absolute; top: 20px; bottom: 60px; left: 10px; width: 36px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='180'%3E%3Cg fill='none' stroke-width='7'%3E%3Cpath d='M18 -180C2 -135 2 -135 18 -90S34 -45 18 0S2 45 18 90S34 135 18 180S2 225 18 270S34 315 18 360' pathLength='540' stroke='%23C06B86'/%3E%3Cpath d='M18 -180C2 -135 2 -135 18 -90S34 -45 18 0S2 45 18 90S34 135 18 180S2 225 18 270S34 315 18 360' pathLength='540' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-y center top; }
.pasos li { position: relative; counter-increment: n; min-height: 56px; padding-left: 76px; font-size: 16px; line-height: 1.6; color: #6b6258; }
.pasos li::before { content: counter(n); position: absolute; left: 0; top: 0; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: #F6D7E0; box-shadow: 0 0 0 6px #FCF6EE; font: 800 26px/1 'Baloo 2', Nunito, sans-serif; color: #A94F6D; }
.pasos li:nth-child(2)::before { background: #DCEDD8; color: #3f6b3b; }
.pasos li:nth-child(3)::before { background: #D6E6F2; color: #3a6484; }
.pasos b { display: block; margin-bottom: 2px; font: 800 20px/1.25 'Baloo 2', Nunito, sans-serif; color: #4A443D; }
@media (min-width: 760px) {
  .pasos ol { grid-template-columns: repeat(3, 1fr); gap: 34px; }
  .pasos ol::before { top: 10px; bottom: auto; left: 0; right: calc((100% - 68px) / 3 - 28px); width: auto; height: 36px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='36'%3E%3Cg fill='none' stroke-width='7'%3E%3Cpath d='M-180 18C-135 2 -135 2 -90 18S-45 34 0 18S45 2 90 18S135 34 180 18S225 2 270 18S315 34 360 18' pathLength='540' stroke='%23C06B86'/%3E%3Cpath d='M-180 18C-135 2 -135 2 -90 18S-45 34 0 18S45 2 90 18S135 34 180 18S225 2 270 18S315 34 360 18' pathLength='540' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-x left center; }
  .pasos li { padding: 74px 0 0; }
}
.medida { display: grid; gap: 22px; scroll-margin-top: 80px; }
.medida p { margin: 10px 0 0; font-size: 17px; line-height: 1.6; color: #6b6258; max-width: 34em; }
@media (min-width: 860px) { .medida { grid-template-columns: 1fr 1fr; gap: 48px; align-items: start; } }
</style>
