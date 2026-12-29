<script setup lang="ts">
definePageMeta({ layout: false })
const { t, idioma } = useTiendaI18n()

const supabase = useSupabaseClient()

const { data: patrones } = await useAsyncData('tienda-catalogo', async () => {
  const { data, error } = await supabase
    .from('patrones')
    .select('slug, titulo, precio, precio_descuento, estado, dificultad, thumbnail_path, fecha_lanzamiento, destacado, creado_en')
    .in('estado', ['publicado', 'preventa'])
    .order('destacado', { ascending: false })
    .order('creado_en', { ascending: false })
  if (error) throw error
  return data ?? []
})

function efectivo(p: any): number { return Number(p.precio_descuento ?? p.precio) }

// En español (lo que ven los buscadores) el título dice qué se vende, no solo la marca.
useSeo(() => ({
  titulo: idioma.value === 'es' ? 'Patrones de amigurumi en PDF: gratis y de pago | NuditosCol' : t.value.heroTitulo,
  descripcion: idioma.value === 'es'
    ? 'Descarga patrones de amigurumi y crochet en PDF, con fotos del paso a paso. Hay opciones gratis y para cada nivel. Llegan a tu correo, sin crear cuenta.'
    : t.value.heroSub,
  ruta: '/tienda-de-patrones',
  imagen: '/og/tienda.jpg',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([['NuditosCol', '/'], ['Patrones de amigurumi', '/tienda-de-patrones']]),
      {
        '@type': 'ItemList',
        itemListElement: (patrones.value ?? []).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.titulo, url: `${SITIO}/tienda-de-patrones/${p.slug}` })),
      },
    ],
  },
}))

// --- Filtros ---
const busqueda = ref('')
const orden = ref<'recientes' | 'precio-asc' | 'precio-desc'>('recientes')
const soloPreventa = ref(false)
const soloOfertas = ref(false)

const filtrados = computed(() => {
  let lista = [...(patrones.value ?? [])]
  const q = busqueda.value.trim().toLowerCase()
  if (q) lista = lista.filter(p => p.titulo.toLowerCase().includes(q))
  if (soloPreventa.value) lista = lista.filter(p => p.estado === 'preventa')
  if (soloOfertas.value) lista = lista.filter(p => p.precio_descuento != null)

  if (orden.value === 'precio-asc') lista.sort((a, b) => efectivo(a) - efectivo(b))
  else if (orden.value === 'precio-desc') lista.sort((a, b) => efectivo(b) - efectivo(a))
  return lista
})

function limpiar() {
  busqueda.value = ''
  orden.value = 'recientes'
  soloPreventa.value = false
  soloOfertas.value = false
}

// Estilos inline reutilizados para los chips de filtro.
const chipOn = 'padding:11px 16px;border-radius:14px;border:1.5px solid #C06B86;background:#F6D7E0;color:#C06B86;font-size:14px;font-weight:800;cursor:pointer'
const chipOff = 'padding:11px 16px;border-radius:14px;border:1.5px solid #ECE3D6;background:#FDFAF5;color:#7d7368;font-size:14px;font-weight:700;cursor:pointer'
</script>

<template>
  <TiendaShell>
    <PortadaHilo color="#F6D7E0">
      <div class="t-hero">
        <span class="ph-chip">{{ t.heroBadge }}</span>
        <h1>{{ t.heroTitulo }}</h1>
        <p>{{ t.heroSub }}</p>
      </div>
      <!-- Personajes de la marca, basados en los patrones de Maira. -->
      <template #asoma>
        <div class="t-asoma" aria-hidden="true">
          <img src="/personajes/catrin.svg" alt="" width="260" height="466" class="a-catrin">
          <img src="/personajes/pinguino-rosa.svg" alt="" width="340" height="268" class="a-rosa">
          <img src="/personajes/pinguino-gris.svg" alt="" width="340" height="268" class="a-gris">
          <img src="/personajes/abejita.svg" alt="" width="330" height="302" class="a-abeja">
        </div>
      </template>
    </PortadaHilo>

    <!-- Filtros -->
    <section data-entra style="max-width:1160px;margin:0 auto;padding:22px 22px 0">
      <div style="background:#fff;border:1px solid #ECE3D6;border-radius:20px;padding:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center">
        <div style="position:relative;flex:1 1 240px;min-width:200px">
          <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#B5A99B">🔍</span>
          <input
            v-model="busqueda"
            type="text"
            :placeholder="t.buscar"
            style="width:100%;padding:11px 14px 11px 40px;border:1.5px solid #ECE3D6;border-radius:14px;font-size:15px;color:#4A443D;background:#FDFAF5;outline:none"
          >
        </div>

        <select
          v-model="orden"
          style="padding:11px 14px;border:1.5px solid #ECE3D6;border-radius:14px;font-size:15px;font-weight:600;color:#4A443D;background:#FDFAF5;outline:none;cursor:pointer"
        >
          <option value="recientes">{{ t.ordRecientes }}</option>
          <option value="precio-asc">{{ t.ordAsc }}</option>
          <option value="precio-desc">{{ t.ordDesc }}</option>
        </select>

        <button
          type="button"
          class="t-chip"
          :style="soloPreventa ? chipOn : chipOff"
          @click="soloPreventa = !soloPreventa"
        >
          {{ t.chipPreventa }}
        </button>
        <button
          type="button"
          class="t-chip"
          :style="soloOfertas ? chipOn : chipOff"
          @click="soloOfertas = !soloOfertas"
        >
          {{ t.chipOfertas }}
        </button>

        <button
          v-if="busqueda || soloPreventa || soloOfertas || orden !== 'recientes'"
          type="button"
          style="padding:11px 14px;border:none;background:none;font-size:14px;font-weight:700;color:#C06B86;cursor:pointer"
          @click="limpiar"
        >
          {{ t.limpiar }}
        </button>
      </div>
    </section>

    <!-- Grilla -->
    <section style="max-width:1160px;margin:0 auto;padding:24px 22px 60px">
      <div v-if="!filtrados.length" style="background:#fff;border:1px dashed #ECE3D6;border-radius:20px;padding:56px 22px;text-align:center;color:#9A9085">
        <template v-if="(patrones?.length ?? 0) === 0">{{ t.vacioSin }}</template>
        <template v-else>{{ t.vacioFiltro }}</template>
      </div>

      <div v-else class="t-grid" data-entra="hijos">
        <NuxtLink
          v-for="p in filtrados"
          :key="p.slug"
          :to="`/tienda-de-patrones/${p.slug}`"
          class="t-card t-alza"
        >
          <div class="t-thumb">
            <FotoLiviana v-if="p.thumbnail_path" bucket="patrones-thumbs" :path="p.thumbnail_path" :alt="`Patrón de amigurumi ${p.titulo}`" tamanos="(min-width: 1160px) 270px, (min-width: 960px) 24vw, (min-width: 640px) 32vw, 46vw" />
            <div v-else class="t-thumb-ph">🧶</div>
            <span v-if="p.estado === 'preventa'" class="t-badge" style="background:#C06B86">{{ t.bPreventa }}</span>
            <span v-else-if="efectivo(p) === 0" class="t-badge" style="background:#4E7A4A">{{ t.bGratis }}</span>
            <span v-else-if="p.precio_descuento" class="t-badge" style="background:#4E7A4A">{{ t.bOferta }}</span>
          </div>
          <div style="padding:12px 14px 14px">
            <p style="margin:0;font-weight:800;color:#4A443D;font-size:15px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:38px">{{ p.titulo }}</p>
            <p v-if="p.dificultad" style="margin:4px 0 0;font-size:12px;text-transform:capitalize;color:#A69C90">{{ p.dificultad }}</p>
            <div style="margin-top:8px;display:flex;align-items:baseline;gap:6px">
              <span v-if="efectivo(p) === 0" style="font-weight:800;color:#4E7A4A;font-size:18px">{{ t.gratis }}</span>
              <template v-else>
                <span style="font-weight:800;color:#C06B86;font-size:18px">${{ efectivo(p).toFixed(2) }}</span>
                <span v-if="p.precio_descuento" style="font-size:13px;color:#A69C90;text-decoration:line-through">${{ Number(p.precio).toFixed(2) }}</span>
                <span style="font-size:11px;color:#A69C90">USD</span>
              </template>
            </div>
            <span class="t-ver">{{ t.ver }}</span>
          </div>
        </NuxtLink>
      </div>
    </section>

    <section v-if="idioma === 'es'" class="t-info" data-entra>
      <h2>Patrones de amigurumi en PDF, explicados paso a paso</h2>
      <p>Cada patrón indica su nivel para que elijas según tu experiencia. Los de principiante son buenos para empezar, y varios son gratis.</p>
      <h3>¿Cómo recibo el patrón?</h3>
      <p>Escribes tu correo y ahí te llega el enlace para descargar el PDF. No necesitas crear una cuenta.</p>
      <h3>¿Los patrones gratis piden tarjeta?</h3>
      <p>No. Solo tu correo, para enviarte el PDF.</p>
      <h3>¿Qué es una preventa?</h3>
      <p>Reservas el patrón antes de que salga y lo recibes en tu correo el día del lanzamiento.</p>
      <p>¿Vas a vender lo que tejas? Usa la <NuxtLink to="/calculadora-precio-amigurumi">calculadora de precio para amigurumis</NuxtLink> o lee <NuxtLink to="/guias/cuanto-cobrar-por-un-amigurumi">cuánto cobrar por un amigurumi</NuxtLink>.</p>
    </section>
  </TiendaShell>
</template>

<style scoped>
.t-hero { max-width: 540px; margin: 0 auto; text-align: center; }
.t-asoma img { position: absolute; height: auto; }
.a-catrin { left: calc(50% - 570px); bottom: -40px; width: 172px; }
.a-rosa { left: calc(50% - 425px); bottom: 14px; width: 150px; }
.a-gris { right: calc(50% - 425px); bottom: 10px; width: 142px; }
.a-abeja { right: calc(50% - 575px); bottom: 168px; width: 176px; transform: rotate(-8deg) scaleX(-1); }
@media (max-width: 1179px) {
  .t-hero { padding-bottom: 116px; }
  .a-catrin { left: 8%; width: 104px; bottom: -44px; }
  .a-rosa { left: 32%; width: 110px; }
  .a-gris { right: 27%; width: 104px; }
  .a-abeja { right: 5%; width: 112px; bottom: 62px; }
}
@media (max-width: 599px) {
  .t-hero { padding-bottom: 92px; }
  .a-catrin { left: 4%; width: 84px; bottom: -34px; }
  .a-rosa { left: 28%; width: 98px; }
  .a-gris { display: none; }
  .a-abeja { right: 6%; width: 98px; bottom: 58px; }
}
.t-info { max-width: 760px; margin: 0 auto; padding: 0 22px 40px; font-size: 16px; line-height: 1.65; color: #6b6258; }
.t-info h2 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 28px; line-height: 1.15; color: #4A443D; }
.t-info h3 { margin: 20px 0 0; font-weight: 800; font-size: 17px; color: #4A443D; }
.t-info p { margin: 6px 0 0; }
.t-info a { color: #C06B86; font-weight: 800; }
.t-alza { transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
.t-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}
@media (min-width: 640px) { .t-grid { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 960px) { .t-grid { grid-template-columns: repeat(4, 1fr); } }

.t-card {
  display: block;
  background: #fff;
  border: 1px solid #ECE3D6;
  border-radius: 20px;
  overflow: hidden;
  text-decoration: none;
}
.t-card:hover { transform: translateY(-3px); box-shadow: 0 16px 30px -18px rgba(74,68,61,.45); border-color: #F0C9D6; }
.t-thumb { position: relative; aspect-ratio: 1/1; background: #F9EFE6; overflow: hidden; }
.t-thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform .3s ease; }
.t-card:hover .t-thumb img { transform: scale(1.05); }
.t-thumb-ph { display: flex; align-items: center; justify-content: center; height: 100%; font-size: 40px; }
.t-badge {
  position: absolute; left: 10px; top: 10px;
  padding: 3px 10px; border-radius: 999px;
  font-size: 11px; font-weight: 800; color: #fff;
}
.t-ver { display: inline-block; margin-top: 10px; font-size: 13px; font-weight: 800; color: #C06B86; }
</style>
