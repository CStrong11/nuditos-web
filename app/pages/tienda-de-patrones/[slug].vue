<script setup lang="ts">
definePageMeta({ layout: false })

const route = useRoute()
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const slug = route.params.slug as string
const { t, idioma } = useTiendaI18n()

const { data } = await useAsyncData(`patron-${slug}`, async () => {
  const { data: p, error } = await supabase
    .from('patrones')
    .select('id, slug, titulo, descripcion, precio, precio_descuento, estado, dificultad, thumbnail_path, fecha_lanzamiento')
    .eq('slug', slug)
    .in('estado', ['publicado', 'preventa'])
    .maybeSingle()
  if (error) throw error
  if (!p) return { patron: null, imagenes: [] as string[], opiniones: [] as Opinion[] }

  // Si fallan las fotos o las opiniones, la página sale igual sin ellas.
  const [{ data: imgs }, { data: ops }] = await Promise.all([
    supabase.from('patron_imagenes').select('path').eq('patron_id', p.id).order('orden', { ascending: true }),
    supabase.from('opiniones_patron').select('id, nombre, estrellas, comentario, creado_en')
      .eq('patron_id', p.id).eq('visible', true).order('creado_en', { ascending: false }),
  ])
  return { patron: p, imagenes: (imgs ?? []).map(i => i.path), opiniones: (ops ?? []) as Opinion[] }
})

const patron = computed(() => data.value?.patron ?? null)
const opiniones = computed(() => data.value?.opiniones ?? [])
const media = computed(() => promedio(opiniones.value))

// Un patrón que no existe (o se despublicó) responde 404, no una página vacía.
if (import.meta.server && !patron.value) setResponseStatus(useRequestEvent()!, 404)

function thumbUrl(path: string | null): string | null {
  if (!path) return null
  return supabase.storage.from('patrones-thumbs').getPublicUrl(path).data.publicUrl
}
const efectivo = computed(() => patron.value ? Number(patron.value.precio_descuento ?? patron.value.precio) : 0)
const esGratis = computed(() => efectivo.value === 0)

// Galería: thumbnail primero + fotos extra. imgActiva es la mostrada en grande.
const galeria = computed<string[]>(() => {
  const paths: string[] = []
  if (patron.value?.thumbnail_path) paths.push(patron.value.thumbnail_path)
  for (const p of data.value?.imagenes ?? []) paths.push(p)
  return paths
})
const imgActiva = ref(0)
watch(patron, () => { imgActiva.value = 0 })

// Título como la gente lo busca: "Patrón de amigurumi Abejita en PDF gratis".
const nombre = computed(() => (patron.value?.titulo ?? '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/[\s.]+$/, '').trim())
const CERO_DIAS = { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' }
const PAISES = ['CO', 'MX', 'US', 'ES', 'AR', 'CL', 'PE', 'EC', 'BR', 'PT', 'FR', 'CA']
const ENTREGA_PDF = {
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'USD' },
  shippingDestination: PAISES.map(addressCountry => ({ '@type': 'DefinedRegion', addressCountry })),
  deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: CERO_DIAS, transitTime: CERO_DIAS },
}
// Lo mismo que dice /reembolsos: si cambia allá, cambiarlo aquí.
const DEVOLUCION = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: PAISES,
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 5,
  returnFees: 'https://schema.org/FreeReturn',
  refundType: 'https://schema.org/FullRefund',
  merchantReturnLink: `${SITIO}/reembolsos#patrones`,
}
useSeo(() => {
  const p = patron.value
  const ruta = `/tienda-de-patrones/${slug}`
  if (!p) return { titulo: 'Patrón no encontrado — NuditosCol', ruta, indexar: false }
  const base = /^patr[oó]n/i.test(nombre.value) ? `${nombre.value} de amigurumi` : `Patrón de amigurumi ${nombre.value}`
  const precio = esGratis.value ? 'Gratis' : `$${efectivo.value.toFixed(2)} USD`
  const descripcion = `${base} en PDF. ${precio}${p.dificultad ? `, nivel ${p.dificultad}` : ''}. ${p.descripcion ?? ''}`
  const imagenes = galeria.value.map(i => thumbUrl(i)!)
  return {
    titulo: idioma.value === 'es' ? `${base} en PDF${esGratis.value ? ' gratis' : ''} | NuditosCol` : `${nombre.value} — NuditosCol`,
    descripcion,
    ruta,
    imagen: imagenes[0],
    tipo: 'product',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        migas([['NuditosCol', '/'], ['Patrones de amigurumi', '/tienda-de-patrones'], [nombre.value, ruta]]),
        {
          '@type': 'Product',
          name: `${base} (PDF)`,
          description: recortar(p.descripcion || descripcion, 500),
          image: imagenes,
          sku: p.slug,
          category: 'Patrones de amigurumi',
          brand: { '@type': 'Brand', name: 'NuditosCol' },
          // Solo opiniones reales de este patrón, las mismas que se leen abajo.
          ...(opiniones.value.length ? {
            aggregateRating: { '@type': 'AggregateRating', ratingValue: media.value, reviewCount: opiniones.value.length, bestRating: 5, worstRating: 1 },
            review: opiniones.value.slice(0, 10).map(o => ({
              '@type': 'Review',
              author: { '@type': 'Person', name: o.nombre },
              datePublished: o.creado_en.slice(0, 10),
              reviewRating: { '@type': 'Rating', ratingValue: o.estrellas, bestRating: 5, worstRating: 1 },
              ...(o.comentario ? { reviewBody: o.comentario } : {}),
            })),
          } : {}),
          offers: {
            '@type': 'Offer',
            url: SITIO + ruta,
            price: efectivo.value.toFixed(2),
            priceCurrency: 'USD',
            availability: `https://schema.org/${p.estado === 'preventa' ? 'PreOrder' : 'InStock'}`,
            hasMerchantReturnPolicy: DEVOLUCION,
            // El PDF llega por correo, gratis y al momento. En preventa llega el día
            // del lanzamiento, así que ahí no se declara entrega.
            ...(p.estado === 'preventa' ? {} : { shippingDetails: ENTREGA_PDF }),
          },
        },
      ],
    },
  }
})

// --- Compra ---
const modalAbierto = ref(false)
const email = ref('')
const procesando = ref(false)
const errorCompra = ref<string | null>(null)

watchEffect(() => { if (user.value?.email) email.value = user.value.email })
const emailValido = computed(() => /.+@.+\..+/.test(email.value.trim()))

async function comprar() {
  if (!emailValido.value || !patron.value) return
  errorCompra.value = null
  procesando.value = true
  try {
    if (esGratis.value) {
      // Gratis: sin pago. Registramos y enviamos el PDF al correo.
      await $fetch('/api/tienda/gratis', {
        method: 'POST',
        body: { patronId: patron.value.id, email: email.value.trim() },
      })
      navigateTo('/tienda-de-patrones/gracias')
      return
    }
    const { url } = await $fetch<{ url: string }>('/api/tienda/checkout', {
      method: 'POST',
      body: { patronId: patron.value.id, email: email.value.trim() },
    })
    window.location.href = url
  } catch (e: any) {
    errorCompra.value = e?.statusMessage || t.value.errCompra
    procesando.value = false
  }
}
</script>

<template>
  <TiendaShell>
    <div style="max-width:1000px;margin:0 auto;padding:clamp(24px,4vw,44px) 22px 60px">
      <div v-if="!patron" style="background:#fff;border:1px solid #ECE3D6;border-radius:20px;padding:56px 22px;text-align:center;color:#9A9085">
        {{ t.noEncontrado }}
        <NuxtLink to="/tienda-de-patrones" style="display:block;margin-top:12px;font-weight:800;color:#C06B86">← {{ t.volver }}</NuxtLink>
      </div>

      <template v-else>
        <NuxtLink to="/tienda-de-patrones" style="font-size:14px;font-weight:700;color:#7d7368">← {{ t.volver }}</NuxtLink>

        <div style="margin-top:14px;display:grid;gap:clamp(20px,4vw,40px);grid-template-columns:1fr" class="t-detalle" data-entra="hijos">
          <!-- Galería -->
          <div>
            <div style="position:relative;aspect-ratio:1/1;border:1px solid #ECE3D6;border-radius:24px;overflow:hidden;background:#F9EFE6">
              <FotoLiviana v-if="galeria.length" bucket="patrones-thumbs" :path="galeria[imgActiva]!" :alt="`Patrón de amigurumi ${nombre}`" tamanos="(min-width: 1000px) 470px, (min-width: 760px) 47vw, 92vw" prioridad style="width:100%;height:100%;object-fit:cover" />
              <div v-else style="display:flex;align-items:center;justify-content:center;height:100%;font-size:72px">🧶</div>
              <span v-if="patron.estado === 'preventa'" style="position:absolute;left:14px;top:14px;padding:5px 14px;border-radius:999px;background:#C06B86;color:#fff;font-size:13px;font-weight:800">{{ t.bPreventa }}</span>
            </div>
            <!-- Miniaturas -->
            <div v-if="galeria.length > 1" style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
              <button
                v-for="(p, i) in galeria"
                :key="p"
                type="button"
                @click="imgActiva = i"
                :style="`width:66px;height:66px;border-radius:14px;overflow:hidden;cursor:pointer;padding:0;background:#F9EFE6;border:2px solid ${i === imgActiva ? '#C06B86' : '#ECE3D6'}`"
              >
                <FotoLiviana bucket="patrones-thumbs" :path="p" tamanos="66px" style="width:100%;height:100%;object-fit:cover" />
              </button>
            </div>
          </div>

          <!-- Info -->
          <div>
            <h1 style="margin:0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:clamp(28px,4vw,42px);line-height:1.08;letter-spacing:-.02em;color:#4A443D">{{ patron.titulo }}</h1>
            <p v-if="patron.dificultad" style="margin:8px 0 0;font-size:14px;text-transform:capitalize;color:#A69C90">{{ t.nivel }} {{ patron.dificultad }}</p>
            <a v-if="opiniones.length" href="#opiniones" style="margin-top:10px;display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:#7d7368">
              <Estrellas :valor="media" :tam="18" />
              {{ media.toLocaleString(idioma, { minimumFractionDigits: 1 }) }} ({{ opiniones.length }})
            </a>

            <div style="margin-top:16px;display:flex;align-items:baseline;gap:10px">
              <span v-if="esGratis" style="font-weight:800;color:#4E7A4A;font-size:34px">{{ t.gratis }}</span>
              <template v-else>
                <span style="font-weight:800;color:#C06B86;font-size:34px">${{ efectivo.toFixed(2) }}</span>
                <span v-if="patron.precio_descuento" style="font-size:18px;color:#A69C90;text-decoration:line-through">${{ Number(patron.precio).toFixed(2) }}</span>
                <span style="font-size:14px;color:#A69C90">USD</span>
              </template>
            </div>

            <p v-if="patron.estado === 'preventa' && patron.fecha_lanzamiento" style="margin:14px 0 0;background:#F6D7E0;color:#C06B86;padding:10px 14px;border-radius:14px;font-size:14px;font-weight:600">
              {{ t.preventaPre }}<strong>{{ patron.fecha_lanzamiento }}</strong>{{ t.preventaPost }}
            </p>

            <p v-if="patron.descripcion" style="margin:18px 0 0;white-space:pre-line;font-size:15px;line-height:1.7;color:#6b6258">{{ patron.descripcion }}</p>

            <button
              class="t-alza"
              style="margin-top:26px;width:100%;padding:16px;border:none;border-radius:18px;background:#C06B86;color:#fff;font-size:17px;font-weight:800;cursor:pointer;box-shadow:0 14px 26px -12px rgba(192,107,134,.85)"
              @click="modalAbierto = true"
            >
              {{ patron.estado === 'preventa' ? t.btnReservar : (esGratis ? t.btnGratis : t.btnComprar) }}
            </button>
            <p style="margin:12px 0 0;font-size:13px;color:#A69C90">{{ t.nota }}</p>
          </div>
        </div>

        <OpinionesPatron v-if="opiniones.length" :opiniones="opiniones" data-entra />
      </template>
    </div>

    <!-- Modal de compra -->
    <div v-if="modalAbierto" style="position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:rgba(40,34,30,.45);padding:16px" @click.self="modalAbierto = false">
      <div style="width:100%;max-width:400px;background:#fff;border-radius:24px;padding:24px">
        <h2 style="margin:0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:20px;color:#4A443D">{{ t.modalTit }}</h2>
        <p style="margin:6px 0 0;font-size:14px;color:#7d7368">{{ t.modalSub }}</p>
        <input
          v-model="email"
          type="email"
          inputmode="email"
          autocapitalize="none"
          placeholder="tucorreo@ejemplo.com"
          style="margin-top:16px;width:100%;padding:13px 16px;border:1.5px solid #ECE3D6;border-radius:14px;font-size:15px;color:#4A443D;background:#FDFAF5;outline:none"
          @keyup.enter="comprar"
        >
        <p v-if="errorCompra" style="margin:8px 0 0;font-size:14px;color:#C0392B">{{ errorCompra }}</p>
        <div style="margin-top:16px;display:flex;gap:10px">
          <button style="flex:1;padding:13px;border:1.5px solid #ECE3D6;border-radius:14px;background:#fff;font-size:15px;font-weight:700;color:#7d7368;cursor:pointer" @click="modalAbierto = false">
            {{ t.cancelar }}
          </button>
          <button
            style="flex:1;padding:13px;border:none;border-radius:14px;background:#C06B86;font-size:15px;font-weight:800;color:#fff;cursor:pointer"
            :style="(!emailValido || procesando) ? 'opacity:.45;cursor:default' : ''"
            :disabled="!emailValido || procesando"
            @click="comprar"
          >
            {{ procesando ? t.momento : (esGratis ? t.enviarmelo : t.irPagar) }}
          </button>
        </div>
      </div>
    </div>
  </TiendaShell>
</template>

<style scoped>
.t-alza { transition: transform .18s ease, box-shadow .18s ease; }
.t-alza:hover { transform: translateY(-2px); }
@media (min-width: 760px) { .t-detalle { grid-template-columns: 1fr 1fr !important; align-items: start; } }
</style>
