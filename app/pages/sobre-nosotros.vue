<script setup lang="ts">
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

const HISTORIA = [
  { cuando: 'De pequeña', titulo: 'La abuela le enseña', texto: 'Maira aprende a tejer con su abuela.' },
  { cuando: '2023', titulo: 'Vuelve a tomar la aguja', texto: 'Con más tiempo en casa, empieza a practicar en serio.', foto: 'abejita', alt: 'Abejita tejida a crochet vista de lado, sobre flores tejidas' },
  { cuando: 'Un día cualquiera', titulo: '¿Y tú vendes?', texto: 'Alguien se lo pregunta, y así empieza a tejer para vender.', foto: 'pinguino-rosa', alt: 'Mano sosteniendo un pingüinito rosado tejido a crochet' },
  { cuando: 'Con los pedidos', titulo: 'Las cuentas se enredan', texto: 'A veces sobra hilo y a veces se acaba antes de tiempo. Los precios salen al ojo.' },
  { cuando: 'La idea', titulo: 'Se la cuenta a un amigo', texto: 'Cristian es desarrollador y quiso ayudar. Entre los dos hicieron la app.' },
]
const PREGUNTAS = [
  { p: '¿Cuánto hilo me queda?', r: 'La app descuenta lo que usas y avisa cuando queda poco.' },
  { p: '¿Cuánto me costó hacerlo?', r: 'Suma el hilo, los insumos y tus horas de cada proyecto.' },
  { p: '¿Cuánto cobro?', r: 'Con el costo real a la vista, el precio deja de ser un cálculo al ojo.' },
]
const HACEMOS = [
  { a: '/', emoji: '📱', titulo: 'La app', texto: 'Hilos, insumos, proyectos y costos en un solo lugar.', fondo: '#DCEDD8' },
  { a: '/tienda-de-patrones', emoji: '🧶', titulo: 'Patrones en PDF', texto: 'Para tejer tus propios amigurumis. Algunos son gratis.', fondo: '#F6D7E0' },
  { a: '/catalogo', emoji: '🧸', titulo: 'Amigurumis por encargo', texto: 'Maira los teje a mano y se piden por WhatsApp.', fondo: '#D6E6F2' },
  { a: '/calculadora-precio-amigurumi', emoji: '🧮', titulo: 'Calculadora y guías', texto: 'Gratis, para ponerle precio a lo que tejes.', fondo: '#FBE9C9' },
]
</script>

<template>
  <TiendaShell solo-es>
    <div class="sn">
      <section class="portada">
        <div class="ancho portada-in" data-entra="hijos">
          <div>
            <span class="chip">Montería, Córdoba · Colombia</span>
            <h1>NuditosCol nació de unas <em>cuentas enredadas</em></h1>
            <p>Somos dos amigos: Maira teje y Cristian programa. Esto es lo que salió de juntar las dos cosas.</p>
          </div>
          <img src="/nosotros/maira-y-cristian.webp" width="880" height="942" alt="Maira con su aguja de crochet y Cristian dibujado como un gatito con un ovillo" class="equipo" fetchpriority="high">
        </div>
        <div class="hilo-ancho" aria-hidden="true" />
      </section>

      <section class="ancho historia" aria-labelledby="h-historia">
        <h2 id="h-historia" data-entra>Todo cuelga de un hilo</h2>
        <ol data-entra="hijos">
          <li v-for="h in HISTORIA" :key="h.titulo">
            <div class="paso">
              <img v-if="h.foto" :src="`/nosotros/${h.foto}.webp`" :alt="h.alt" width="720" height="480" loading="lazy">
              <div>
                <span class="cuando">{{ h.cuando }}</span>
                <h3>{{ h.titulo }}</h3>
                <p>{{ h.texto }}</p>
              </div>
            </div>
          </li>
        </ol>
        <img src="/logo-web.webp" alt="" class="nudo" width="120" loading="lazy">
      </section>

      <section class="preguntas">
        <div class="ancho preguntas-in" data-entra="hijos">
          <div>
            <h2>Tres preguntas sin respuesta</h2>
            <p class="intro">Eran las de Maira, y son las de casi toda persona que teje para vender. Por eso existe la app.</p>
            <dl>
              <div v-for="q in PREGUNTAS" :key="q.p">
                <dt>{{ q.p }}</dt>
                <dd>{{ q.r }}</dd>
              </div>
            </dl>
            <NuxtLink to="/" class="boton claro">Conocer la app</NuxtLink>
          </div>
          <div class="telefono"><img src="/capturas/proyectos.jpg" width="739" height="1600" alt="Proyectos en la app de NuditosCol, con el tiempo, el hilo y lo que cuesta cada uno" loading="lazy"></div>
        </div>
      </section>

      <section class="ancho" aria-labelledby="h-quien">
        <h2 id="h-quien" data-entra>Quién hace qué</h2>
        <p class="bajada" data-entra>Así nos vas a ver por toda la página: Maira es Maira, y Cristian es el gatito.</p>
        <div class="dos" data-entra="hijos">
          <article class="persona rosa">
            <img src="/nosotros/maira.webp" width="800" height="815" alt="Dibujo de Maira" class="dibujo" loading="lazy">
            <div>
              <h3>Maira</h3>
              <p>Diseña los patrones de la tienda y teje a mano los amigurumis del catálogo.</p>
            </div>
          </article>
          <article class="persona azul">
            <img src="/nosotros/gatito.webp" width="560" height="556" alt="Dibujo de Cristian como gatito, con su ovillo" class="dibujo" loading="lazy">
            <div>
              <h3>Cristian</h3>
              <p>Desarrolla la app y esta página, para que las cuentas no se vuelvan a enredar.</p>
            </div>
          </article>
        </div>
      </section>

      <section class="ancho" aria-labelledby="h-hacemos">
        <h2 id="h-hacemos" data-entra>Lo que encuentras aquí</h2>
        <ul class="hacemos" data-entra="hijos">
          <li v-for="h in HACEMOS" :key="h.a">
            <NuxtLink :to="h.a" :style="{ background: h.fondo }">
              <span aria-hidden="true">{{ h.emoji }}</span>
              <strong>{{ h.titulo }}</strong>
              {{ h.texto }}
            </NuxtLink>
          </li>
        </ul>
      </section>

      <section class="ancho">
        <div class="cierre" data-entra>
          <img src="/nosotros/abejita-frente.webp" width="720" height="480" alt="Abejita amarilla tejida a crochet, de frente" loading="lazy">
          <div>
            <h2>¿Te tejemos algo?</h2>
            <p>Mira el catálogo o cuéntanos tu idea. Y si quieres ver lo que hacemos, estamos en Instagram.</p>
            <div class="botones">
              <NuxtLink to="/catalogo" class="boton">Ver el catálogo</NuxtLink>
              <a :href="INSTAGRAM" target="_blank" rel="noopener me" class="boton borde">@nuditos.col_</a>
            </div>
            <p class="oficial">Nos llamamos <strong>NuditosCol</strong>, todo junto. Nuestros sitios oficiales son <strong>nuditoscol.com</strong> y ese Instagram.</p>
          </div>
        </div>
      </section>
    </div>
  </TiendaShell>
</template>

<style scoped>
.sn { --borde: #ECE3D6; --rosa: #A94F6D; font-size: 17px; line-height: 1.6; color: #6b6258; }
.ancho { max-width: 1080px; margin: 0 auto; padding-inline: 22px; }
.sn > .ancho { padding-top: clamp(52px, 8vw, 92px); }
h1, h2, h3 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; letter-spacing: -.02em; line-height: 1.08; color: #4A443D; text-wrap: balance; }
h2 { font-size: clamp(30px, 4.4vw, 44px); }
h3 { font-size: 23px; line-height: 1.2; }
.sn p { margin: 0; }
.sn img { display: block; max-width: 100%; height: auto; }

/* Portada: rosa que termina en una hebra de hilo */
.portada { background: #F6D7E0; }
.portada-in { display: grid; gap: 20px; align-items: center; padding-top: clamp(34px, 5vw, 60px); padding-bottom: 20px; }
.equipo { width: min(330px, 80vw); height: auto; margin: 0 auto; }
.chip { display: inline-block; padding: 7px 14px; border-radius: 999px; background: #fff; font-size: 14px; font-weight: 800; color: var(--rosa); }
h1 { margin-top: 16px; font-size: clamp(38px, 6vw, 64px); line-height: 1.02; }
h1 em { font-style: normal; color: var(--rosa); }
.portada-in p { margin-top: 16px; max-width: 30em; font-size: 19px; color: #5f4a50; }
@media (min-width: 820px) { .portada-in { grid-template-columns: 1.25fr 1fr; gap: 40px; } .equipo { width: 410px; } }
.hilo-ancho { height: 48px; background: #FDF8F1 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='48'%3E%3Cpath d='M0 0V24C60 0 60 0 120 24S180 48 240 24V0Z' fill='%23F6D7E0'/%3E%3Cg fill='none' stroke-width='9'%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' pathLength='720' stroke='%23C06B86'/%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' pathLength='720' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-x center top; }

/* Historia: los pasos cuelgan de la hebra */
.historia h2 { text-align: center; }
.historia ol { position: relative; margin: 34px 0 0; padding: 0; list-style: none; display: grid; gap: 26px; }
.historia ol::before { content: ''; position: absolute; top: 0; bottom: -10px; left: 0; width: 36px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='180'%3E%3Cg fill='none' stroke-width='7'%3E%3Cpath d='M18 -180C2 -135 2 -135 18 -90S34 -45 18 0S2 45 18 90S34 135 18 180S2 225 18 270S34 315 18 360' pathLength='540' stroke='%23C06B86'/%3E%3Cpath d='M18 -180C2 -135 2 -135 18 -90S34 -45 18 0S2 45 18 90S34 135 18 180S2 225 18 270S34 315 18 360' pathLength='540' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-y center top; }
.historia li { position: relative; padding-left: 52px; }
.paso { overflow: hidden; border-radius: 24px; background: #fff; border: 1px solid var(--borde); }
.paso > div { padding: 20px 22px 22px; }
.paso img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.paso h3 { margin: 4px 0 6px; }
.cuando { font-size: 14px; font-weight: 800; color: var(--rosa); }
.nudo { position: relative; margin: 6px 0 0 -14px; width: 78px; }
@media (min-width: 760px) {
  /* Cada lado apila sus pasos: nunca se tapan, sea cual sea el texto. */
  .historia ol { display: flow-root; }
  .historia ol::before { left: calc(50% - 18px); }
  .historia li { float: left; clear: left; width: 50%; margin-bottom: 40px; padding: 0 46px 0 0; }
  .historia li:nth-child(even) { float: right; clear: right; padding: 0 0 0 46px; }
  .historia li:nth-child(2) { margin-top: 84px; }
  .nudo { margin: 6px auto 0; width: 120px; }
}

/* Preguntas */
.preguntas { margin-top: clamp(56px, 8vw, 96px); padding-block: clamp(50px, 7vw, 84px); background: #4E7A4A; color: #EAF3E7; }
.preguntas-in { display: grid; gap: 40px; align-items: center; }
.preguntas h2 { color: #fff; }
.preguntas .intro { margin-top: 12px; max-width: 32em; font-size: 18px; }
.preguntas dl { display: grid; gap: 18px; margin: 28px 0; }
.preguntas dl > div { padding-left: 18px; border-left: 4px solid #F3B9CB; }
.preguntas dt { font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 22px; line-height: 1.25; color: #fff; }
.preguntas dd { margin: 2px 0 0; }
.telefono { justify-self: center; width: 250px; height: 460px; padding: 9px; overflow: hidden; border-radius: 42px; background: #2f2a25; box-shadow: 0 28px 50px -20px rgba(0, 0, 0, .45); }
.telefono img { width: 100%; height: 100%; border-radius: 34px; object-fit: cover; object-position: top; }
@media (min-width: 820px) { .preguntas-in { grid-template-columns: 1.4fr 1fr; } }

/* Personas */
.sn .bajada { margin-top: 8px; font-size: 18px; }
.dos { display: grid; gap: 22px; margin-top: 26px; }
@media (min-width: 720px) { .dos { grid-template-columns: 1fr 1fr; } }
.persona { overflow: hidden; border-radius: 28px; }
.persona > div { padding: 22px 24px 26px; }
.persona img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.persona .dibujo { padding: 22px 0 0; object-fit: contain; }
.persona h3 { font-size: 28px; }
.persona p { margin-top: 6px; }
.rosa { background: #F6D7E0; color: #6b4653; }
.azul { background: #D6E6F2; color: #3f5668; }

/* Lo que hacemos */
.hacemos { display: grid; gap: 16px; margin: 26px 0 0; padding: 0; list-style: none; }
@media (min-width: 560px) { .hacemos { grid-template-columns: 1fr 1fr; } }
@media (min-width: 960px) { .hacemos { grid-template-columns: repeat(4, 1fr); } }
.hacemos a { display: block; height: 100%; padding: 20px 22px 22px; border-radius: 24px; font-size: 16px; line-height: 1.5; color: #5b534a; transition: transform .18s ease; }
.hacemos a:hover { transform: translateY(-3px); }
.hacemos span { display: block; font-size: 32px; line-height: 1.2; }
.hacemos strong { display: block; margin: 8px 0 4px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 20px; line-height: 1.2; color: #4A443D; }

/* Cierre */
.cierre { display: grid; overflow: hidden; border-radius: 30px; background: #fff; border: 1px solid var(--borde); }
.cierre > img { width: 100%; height: 100%; max-height: 420px; object-fit: cover; }
.cierre > div { padding: clamp(24px, 4vw, 44px); }
.cierre h2 { margin-bottom: 10px; }
@media (min-width: 820px) { .cierre { grid-template-columns: 1fr 1.15fr; align-items: center; } .cierre > img { max-height: none; } }
.botones { display: flex; flex-wrap: wrap; gap: 12px; margin: 22px 0; }
.boton { display: inline-block; padding: 13px 24px; border-radius: 16px; border: 1.5px solid #C06B86; background: #C06B86; font-weight: 800; color: #fff; }
.borde { background: transparent; color: var(--rosa); }
.claro { border-color: #fff; background: #fff; color: #4E7A4A; }
.cierre .oficial { padding-top: 16px; border-top: 1px solid var(--borde); font-size: 15px; }
a:focus-visible { outline: 3px solid #4A7BA6; outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .hacemos a { transition: none; } }
</style>
