<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const RUTA = '/sobre-nosotros'

useSeo(() => ({
  titulo: 'Quiénes somos: la historia de NuditosCol',
  descripcion: 'NuditosCol nació en Montería, Colombia: Maira tejía y vendía sin saber cuánto le costaba cada pieza, y con Cristian creó una app para llevar la cuenta.',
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
        <p>NuditosCol es una marca colombiana de crochet y amigurumi. La hacemos entre dos amigos de Montería, Córdoba: Maira, que teje, y Cristian, que programa.</p>

        <h2>Cómo empezó Maira a tejer</h2>
        <p>Su abuela le enseñó cuando era pequeña. En 2023 tuvo más tiempo en casa, volvió a tomar la aguja y empezó a practicar en serio. Un día le preguntaron si vendía lo que hacía, y así llegaron los primeros pedidos.</p>

        <h2>Por qué hicimos la app</h2>
        <p>Vender trajo un problema nuevo. Maira no sabía cuánto hilo tenía: a veces compraba de más y a veces se le acababa a mitad de una pieza. Tampoco sabía cuánto le costaba cada amigurumi, así que ponía los precios sin tener con qué calcularlos.</p>
        <p>Le contó la idea a Cristian, que es desarrollador, y entre los dos crearon NuditosCol: una app que lleva la cuenta de los hilos, los insumos y las horas, y dice cuánto costó de verdad cada pieza.</p>

        <h2>Quién hace qué</h2>
        <p><strong>Maira</strong> diseña los patrones de la tienda y teje a mano los amigurumis del catálogo.</p>
        <p><strong>Cristian</strong> desarrolla la app y esta página.</p>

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
