<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const RUTA = '/sobre-nosotros'

useSeo(() => ({
  titulo: 'Quiénes somos: Maira y Cristian | NuditosCol',
  descripcion: 'NuditosCol es una marca de crochet de Montería, Colombia: una app para tejedoras que venden, patrones de amigurumi en PDF y amigurumis tejidos a mano por encargo.',
  ruta: RUTA,
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([[MARCA, '/'], ['Sobre nosotros', RUTA]]),
      { '@type': 'AboutPage', url: SITIO + RUTA, name: `Sobre ${MARCA}`, inLanguage: 'es', mainEntity: ORGANIZACION },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <div class="pag">
      <h1>Somos NuditosCol</h1>
      <div class="articulo">
        <p>NuditosCol es una marca colombiana de crochet y amigurumi. La hacemos entre dos: Maira y Cristian, de Montería, Córdoba.</p>

        <h2>Quién hace qué</h2>
        <p><strong>Maira</strong> teje. Diseña los patrones de la tienda y hace a mano los amigurumis del catálogo.</p>
        <p><strong>Cristian</strong> crea la app y esta página.</p>

        <h2>Qué encuentras aquí</h2>
        <ul>
          <li><a href="/">La app</a>, para tejedoras que venden: lleva tu inventario de hilos e insumos y calcula cuánto te costó cada pieza, con materiales y horas.</li>
          <li><NuxtLink to="/tienda-de-patrones">Patrones de amigurumi en PDF</NuxtLink>, algunos gratis.</li>
          <li><NuxtLink to="/catalogo">Amigurumis por encargo</NuxtLink>, que se piden por WhatsApp.</li>
          <li><NuxtLink to="/calculadora-precio-amigurumi">Una calculadora gratis</NuxtLink> y <NuxtLink to="/guias">guías</NuxtLink> para ponerle precio a lo que tejes.</li>
        </ul>

        <h2>Nuestro nombre y sitios oficiales</h2>
        <p>Nos llamamos <strong>NuditosCol</strong>, todo junto. Antes la app aparecía solo como «Nuditos». Estos son nuestros únicos sitios oficiales:</p>
        <ul>
          <li>Página: <a href="/">www.nuditoscol.com</a></li>
          <li>Instagram: <a :href="INSTAGRAM" rel="me">@nuditos.col_</a></li>
        </ul>
      </div>
    </div>
  </TiendaShell>
</template>

<style scoped>
.pag { max-width: 720px; margin: 0 auto; padding: clamp(36px, 6vw, 70px) 22px 30px; }
h1 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(32px, 5vw, 50px); line-height: 1.06; letter-spacing: -.02em; }
</style>
