<script setup lang="ts">
definePageMeta({ layout: false })
const supabase = useSupabaseClient()
const slug = useRoute().params.slug as string

const { data: producto } = await useAsyncData(`catalogo-${slug}`, async () => {
  const { data, error } = await supabase
    .from('catalogo')
    .select('id, slug, titulo, descripcion, categoria, precio, precio_desde, tamano, tiempo_estimado, fotos')
    .eq('slug', slug).eq('estado', 'publicado').maybeSingle()
  if (error && !faltaTabla(error)) throw error
  return data as FilaCatalogo | null
})
if (import.meta.server && !producto.value) setResponseStatus(useRequestEvent()!, 404)

const activa = ref(0)
const fotos = computed(() => producto.value?.fotos ?? [])

useSeo(() => {
  const p = producto.value
  const ruta = `/catalogo/${slug}`
  if (!p) return { titulo: 'Producto no encontrado — NuditosCol', ruta, indexar: false }
  const imagenes = fotos.value.map(f => supabase.storage.from('catalogo').getPublicUrl(f).data.publicUrl)
  const descripcion = `${p.titulo}, tejido a mano por encargo. ${precioCatalogo(p)}${p.precio != null ? ' COP' : ''}. ${p.descripcion ?? ''}`
  return {
    titulo: `${p.titulo} · Tejido a mano por encargo | NuditosCol`,
    descripcion,
    ruta,
    imagen: imagenes[0],
    tipo: 'product',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        migas([['NuditosCol', '/'], ['Catálogo', '/catalogo'], [p.titulo, ruta]]),
        // Google exige precio en los productos: sin precio no se declara.
        ...(p.precio != null ? [{
          '@type': 'Product',
          name: p.titulo,
          description: recortar(p.descripcion || descripcion, 500),
          image: imagenes,
          sku: p.slug,
          ...(p.categoria ? { category: p.categoria } : {}),
          brand: { '@type': 'Brand', name: 'NuditosCol' },
          offers: { '@type': 'Offer', url: SITIO + ruta, price: String(p.precio), priceCurrency: 'COP', availability: 'https://schema.org/MadeToOrder' },
        }] : []),
      ],
    },
  }
})
</script>

<template>
  <TiendaShell solo-es>
    <div class="pag">
      <NuxtLink to="/catalogo" class="volver">← Catálogo</NuxtLink>

      <div v-if="!producto" class="nada">
        No encontramos este producto. Puede que ya no esté en el catálogo.
      </div>

      <div v-else class="detalle" data-entra="hijos">
        <div class="galeria">
          <div class="grande">
            <FotoLiviana v-if="fotos.length" bucket="catalogo" :path="fotos[activa]!" :alt="`${producto.titulo}, tejido a mano`" prioridad tamanos="(min-width: 1080px) 500px, (min-width: 860px) 47vw, 92vw" />
            <span v-else>🧸</span>
          </div>
          <div v-if="fotos.length > 1" class="minis">
            <button v-for="(f, i) in fotos" :key="f" type="button" :class="{ on: i === activa }" :aria-label="`Ver foto ${i + 1}`" @click="activa = i">
              <FotoLiviana bucket="catalogo" :path="f" tamanos="66px" />
            </button>
          </div>
        </div>

        <div>
          <h1>{{ producto.titulo }}</h1>
          <p class="precio">{{ precioCatalogo(producto) }} <small v-if="producto.precio != null">COP{{ ' ' }}cada uno</small></p>
          <ul v-if="producto.tamano || producto.tiempo_estimado" class="datos">
            <li v-if="producto.tamano">📏 {{ producto.tamano }}</li>
            <li v-if="producto.tiempo_estimado">⏱ {{ producto.tiempo_estimado }} aprox.</li>
          </ul>
          <p v-if="producto.descripcion" class="desc">{{ producto.descripcion }}</p>
          <PedidoWhatsapp :producto="producto" />
        </div>
      </div>
    </div>
  </TiendaShell>
</template>

<style scoped>
.pag { max-width: 1080px; margin: 0 auto; padding: clamp(22px, 4vw, 42px) 22px 50px; }
.volver { font-size: 14px; font-weight: 700; color: #7d7368; }
.nada { margin-top: 14px; padding: 56px 22px; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; text-align: center; color: #7d7368; }
.detalle { display: grid; gap: clamp(20px, 4vw, 40px); margin-top: 14px; }
.detalle > div { min-width: 0; }
@media (min-width: 860px) { .detalle { grid-template-columns: 1fr 1fr; align-items: start; } .galeria { position: sticky; top: 90px; } }
.grande { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border-radius: 26px; overflow: hidden; background: #F9EFE6; border: 1px solid #ECE3D6; font-size: 72px; }
.grande img, .minis img { width: 100%; height: 100%; object-fit: cover; }
.minis { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.minis button { width: 66px; height: 66px; padding: 0; border-radius: 14px; overflow: hidden; border: 2px solid #ECE3D6; background: #F9EFE6; cursor: pointer; }
.minis .on { border-color: #C06B86; }
h1 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(30px, 4vw, 42px); line-height: 1.08; letter-spacing: -.02em; overflow-wrap: anywhere; }
.precio { margin: 8px 0 0; font-size: 30px; font-weight: 800; color: #A94F6D; }
.precio small { font-size: 14px; font-weight: 700; color: #7d7368; }
.datos { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.datos li { padding: 7px 13px; border-radius: 12px; background: #DCEDD8; font-size: 14px; font-weight: 700; color: #3f6b3b; }
.desc { margin: 16px 0 0; white-space: pre-line; font-size: 16px; line-height: 1.65; color: #6b6258; }
.detalle .ped { margin-top: 20px; }
</style>
