<script setup lang="ts">
definePageMeta({ layout: false })
const supabase = useSupabaseClient()

type Tarjeta = Pick<FilaBlog, 'slug' | 'titulo' | 'descripcion' | 'portada' | 'portada_alt' | 'publicado_en'>
const { data: articulos } = await useAsyncData('blog', async () => {
  const { data, error } = await supabase
    .from('blog')
    .select('slug, titulo, descripcion, portada, portada_alt, publicado_en')
    .eq('estado', 'publicado').order('publicado_en', { ascending: false })
  if (error && !faltaTabla(error)) throw error
  return (data ?? []) as Tarjeta[]
}, { default: () => [] as Tarjeta[] })

useSeo(() => ({
  titulo: 'Blog de crochet y amigurumi: ideas y consejos | NuditosCol',
  descripcion: 'El blog de NuditosCol: consejos de crochet y amigurumi, ideas para tejer y ayuda para vender lo que haces a mano.',
  ruta: '/blog',
  // Sin artículos todavía no hay nada que mostrar en Google.
  indexar: articulos.value.length > 0,
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([[MARCA, '/'], ['Blog', '/blog']]),
      {
        '@type': 'Blog',
        '@id': `${SITIO}/blog#blog`,
        name: `Blog de ${MARCA}`,
        url: `${SITIO}/blog`,
        inLanguage: 'es',
        publisher: ORGANIZACION,
        blogPost: articulos.value.slice(0, 20).map(a => ({ '@type': 'BlogPosting', headline: a.titulo, url: `${SITIO}/blog/${a.slug}`, datePublished: a.publicado_en })),
      },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <PortadaHilo color="#FBE9C9">
      <div class="b-hero">
        <span class="ph-chip">Para leer entre vuelta y vuelta</span>
        <h1>Blog de NuditosCol</h1>
        <p>Ideas para tejer, consejos de amigurumi y ayuda para vender lo que haces a mano.</p>
      </div>
      <template #asoma>
        <img src="/personajes/pinguino-azul.svg" alt="" width="340" height="268" class="b-azul">
        <img src="/personajes/pinguino-rosa.svg" alt="" width="340" height="268" class="b-rosa">
      </template>
    </PortadaHilo>
    <div class="pag">
      <div v-if="articulos.length" class="lista" data-entra="hijos">
        <NuxtLink v-for="(a, i) in articulos" :key="a.slug" :to="`/blog/${a.slug}`" class="tarjeta">
          <FotoLiviana v-if="a.portada" bucket="blog" :path="a.portada" :alt="a.portada_alt ?? ''" :prioridad="i === 0" tamanos="(min-width: 900px) 330px, (min-width: 620px) 46vw, 92vw" />
          <div>
            <h2>{{ a.titulo }}</h2>
            <p>{{ a.descripcion }}</p>
            <time :datetime="a.publicado_en!">{{ fechaLarga(a.publicado_en!) }}</time>
          </div>
        </NuxtLink>
      </div>
      <p v-else class="vacio" data-entra>Estamos escribiendo los primeros artículos. 🧶 Mientras tanto, aquí tienes nuestras guías.</p>

      <h2 class="sub" data-entra>Guías para vender tus tejidos</h2>
      <TarjetasColor :items="TARJETAS_GUIAS" />
    </div>
  </TiendaShell>
</template>

<style scoped>
.pag { max-width: 1080px; margin: 0 auto; padding: 0 22px 20px; }
.b-hero { max-width: 600px; margin: 0 auto; text-align: center; }
.b-azul, .b-rosa { position: absolute; bottom: 14px; width: 210px; height: auto; }
.b-azul { left: calc(50% - 530px); }
.b-rosa { right: calc(50% - 535px); width: 222px; }
@media (max-width: 1119px) { .b-hero { padding-bottom: 104px; } .b-azul, .b-rosa { width: 128px; } .b-azul { left: calc(50% - 150px); } .b-rosa { right: calc(50% - 155px); width: 136px; } }
.lista { display: grid; gap: 22px; margin-top: 28px; }
@media (min-width: 620px) { .lista { grid-template-columns: 1fr 1fr; } }
@media (min-width: 900px) { .lista { grid-template-columns: repeat(3, 1fr); } }
.tarjeta { display: block; min-width: 0; overflow: hidden; border-radius: 22px; background: #fff; border: 1px solid #ECE3D6; transition: border-color .18s ease; }
.tarjeta:hover { border-color: #E3A9BC; }
.tarjeta img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; background: #F9EFE6; }
.tarjeta > div { padding: 18px 20px 20px; }
.tarjeta h2 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 21px; line-height: 1.2; overflow-wrap: anywhere; }
.tarjeta p { margin: 8px 0 0; font-size: 15px; line-height: 1.55; color: #7d7368; }
.tarjeta time { display: block; margin-top: 12px; font-size: 13px; font-weight: 700; color: #7d7368; }
.vacio { margin-top: 28px; padding: 26px 22px; border-radius: 22px; background: #F6D7E0; font-size: 17px; text-align: center; color: #5f4a50; }
.sub { margin: 44px 0 18px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 26px; }
</style>
