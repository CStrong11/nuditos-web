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
    <section class="hero">
      <span class="chip">Hecho a mano, por encargo</span>
      <h1>Catálogo de amigurumis</h1>
      <p>Elige el que te guste, cuéntanos cómo lo quieres y pídelo por WhatsApp.</p>
    </section>

    <section class="cuerpo">
      <div v-if="categorias.length > 1" class="filtros">
        <button type="button" :class="{ on: !categoria }" @click="categoria = null">Todos</button>
        <button v-for="c in categorias" :key="c" type="button" :class="{ on: categoria === c }" @click="categoria = c">{{ c }}</button>
      </div>

      <div v-if="visibles.length" class="grilla">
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
      <p v-else class="vacio">Estamos preparando las fotos del catálogo. 🧶 Mientras tanto, cuéntanos abajo qué te gustaría.</p>
    </section>

    <section class="cuerpo pasos">
      <h2>¿Cómo funciona?</h2>
      <ol>
        <li><b>Cotiza y pide.</b> Eliges la cantidad y los detalles, y tu pedido llega por WhatsApp ya escrito.</li>
        <li><b>Paga el 50% para iniciar.</b> Maira te confirma el precio y el tiempo de entrega, y empieza a tejer.</li>
        <li><b>Paga el otro 50% al momento de la entrega.</b> Cuando tu pedido esté listo.</li>
      </ol>
    </section>

    <section id="personalizado" class="cuerpo medida">
      <div>
        <h2>¿No ves lo que buscas?</h2>
        <p>Tu mascota, un personaje propio o un regalo especial. Descríbelo y te lo cotizamos. Si tienes una foto, envíala después en el chat.</p>
      </div>
      <PedidoWhatsapp />
    </section>
  </TiendaShell>
</template>

<style scoped>
.hero { max-width: 720px; margin: 0 auto; padding: clamp(40px, 6vw, 72px) 22px 28px; text-align: center; }
.chip { display: inline-block; padding: 6px 14px; border-radius: 999px; background: #F6D7E0; color: #A34F6B; font-size: 13px; font-weight: 800; }
h1, h2 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; color: #4A443D; }
h1 { margin-top: 14px; font-size: clamp(34px, 5.5vw, 56px); line-height: 1.04; letter-spacing: -.03em; }
.hero p { margin: 12px 0 0; font-size: 18px; line-height: 1.6; color: #7d7368; }
.cuerpo { max-width: 1160px; margin: 0 auto; padding: 0 22px clamp(36px, 5vw, 60px); }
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
.vacio { margin: 0; padding: 44px 22px; border-radius: 22px; border: 1px dashed #dccbb8; background: #fff; text-align: center; font-size: 16px; color: #7d7368; }
.pasos ol { display: grid; gap: 14px; margin: 18px 0 0; padding: 0; list-style: none; counter-reset: n; }
@media (min-width: 760px) { .pasos ol { grid-template-columns: repeat(3, 1fr); } }
.pasos li { counter-increment: n; padding: 20px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; font-size: 15px; line-height: 1.6; color: #6b6258; }
.pasos li::before { content: counter(n); display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; margin-bottom: 10px; border-radius: 99px; background: #DCEDD8; font-weight: 800; color: #3f6b3b; }
.pasos b { display: block; color: #4A443D; font-size: 16px; }
.medida { display: grid; gap: 22px; scroll-margin-top: 80px; }
.medida p { margin: 10px 0 0; font-size: 17px; line-height: 1.6; color: #6b6258; max-width: 34em; }
@media (min-width: 860px) { .medida { grid-template-columns: 1fr 1fr; gap: 48px; align-items: start; } }
</style>
