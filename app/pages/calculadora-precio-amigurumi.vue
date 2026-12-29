<script setup lang="ts">
import '~/assets/css/articulo.css'

definePageMeta({ layout: false })
const RUTA = '/calculadora-precio-amigurumi'

// Los campos se guardan como texto para aceptar "12.000" o "12,5".
const MONEDAS: Record<string, { nombre: string, simbolo: string, region: string, dec: number, paso: number }> = {
  COP: { nombre: 'Peso colombiano', simbolo: '$', region: 'es-CO', dec: 0, paso: 1000 },
  MXN: { nombre: 'Peso mexicano', simbolo: '$', region: 'es-MX', dec: 2, paso: 5 },
  ARS: { nombre: 'Peso argentino', simbolo: '$', region: 'es-AR', dec: 0, paso: 500 },
  CLP: { nombre: 'Peso chileno', simbolo: '$', region: 'es-CL', dec: 0, paso: 500 },
  PEN: { nombre: 'Sol peruano', simbolo: 'S/ ', region: 'es-PE', dec: 2, paso: 1 },
  USD: { nombre: 'Dólar', simbolo: 'US$ ', region: 'es-MX', dec: 2, paso: 0.5 },
  EUR: { nombre: 'Euro', simbolo: '€ ', region: 'es-ES', dec: 2, paso: 0.5 },
}
const moneda = ref('COP')
const m = computed(() => MONEDAS[moneda.value]!)

const hiloVacio = () => ({ precio: '', gramos: '', usados: '' })
const vacio = () => ({ hilos: [hiloVacio()], relleno: '', ojitos: '', empaque: '', horas: '', valorHora: '', indirectos: '5', ganancia: '20', comision: '0' })
const f = reactive(vacio())

function ejemplo() {
  moneda.value = 'COP'
  Object.assign(f, { hilos: [{ precio: '12.000', gramos: '100', usados: '60' }], relleno: '2.000', ojitos: '500', empaque: '1.500', horas: '5', valorHora: '8.000', indirectos: '5', ganancia: '20', comision: '0' })
}

const r = computed(() => calcularPrecio({
  hilos: f.hilos.map(h => ({ precio: leerNumero(h.precio), gramos: leerNumero(h.gramos), usados: leerNumero(h.usados) })),
  otros: leerNumero(f.relleno) + leerNumero(f.ojitos) + leerNumero(f.empaque),
  horas: leerNumero(f.horas),
  valorHora: leerNumero(f.valorHora),
  indirectos: leerNumero(f.indirectos),
  ganancia: leerNumero(f.ganancia),
  comision: leerNumero(f.comision),
}))
const listo = computed(() => r.value.precio > 0)
const redondeado = computed(() => Math.ceil(Number((r.value.precio / m.value.paso).toFixed(6))) * m.value.paso)
const sinHoras = computed(() => listo.value && r.value.manoObra === 0)

function plata(n: number) {
  return m.value.simbolo + n.toLocaleString(m.value.region, { minimumFractionDigits: m.value.dec, maximumFractionDigits: m.value.dec })
}

const copiado = ref(false)
async function copiar() {
  const x = r.value
  const texto = [
    `Materiales: ${plata(x.materiales)}`,
    `Mano de obra: ${plata(x.manoObra)}`,
    `Gastos: ${plata(x.indirectos)}`,
    `Costo real: ${plata(x.costo)}`,
    `Precio sugerido: ${plata(redondeado.value)}`,
  ].join('\n')
  try {
    await navigator.clipboard.writeText(texto)
    copiado.value = true
    setTimeout(() => { copiado.value = false }, 2000)
  } catch { /* sin permiso de portapapeles */ }
}

const FAQ = [
  ['¿Cómo se calcula el precio de un amigurumi?', 'Suma los materiales que usaste, más tus horas por el valor de tu hora, más un porcentaje para gastos como luz y herramientas. A ese costo le agregas tu ganancia.'],
  ['¿Sirve cobrar el doble o el triple del material?', 'No es confiable. Un amigurumi pequeño y detallado gasta poco hilo y muchas horas, así que multiplicar el material deja tu trabajo por fuera.'],
  ['¿Cuánto debo poner en el valor de mi hora?', 'Divide lo que quieres ganar al mes entre las horas que de verdad puedes tejer en ese mes. Si quieres ganar $800.000 y tejes 100 horas, tu hora vale $8.000.'],
  ['¿Cómo sé cuántos gramos de hilo usé?', 'Pesa el ovillo antes y después de tejer con una báscula de cocina. La diferencia son los gramos que gastaste.'],
  ['¿Sirve para otras cosas tejidas?', 'Sí. Funciona igual para gorros, bolsos, ropa de bebé o cualquier pieza a crochet o dos agujas.'],
]

useSeo(() => ({
  titulo: 'Calculadora de precio para amigurumis y crochet, gratis | NuditosCol',
  descripcion: '¿Cuánto cobrar por tu amigurumi? Pon tus materiales y horas, y esta calculadora gratis te da el costo real y el precio sugerido. Sin registro.',
  ruta: RUTA,
  imagen: '/og/calculadora.jpg',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      migas([['NuditosCol', '/'], ['Calculadora de precio', RUTA]]),
      {
        '@type': 'WebApplication',
        name: 'Calculadora de precio para amigurumis',
        url: SITIO + RUTA,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        inLanguage: 'es',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@type': 'Organization', name: 'NuditosCol', url: SITIO },
      },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  },
}))
</script>

<template>
  <TiendaShell solo-es>
    <PortadaHilo color="#DCEDD8">
      <div class="c-hero">
        <span class="ph-chip">Gratis y sin registro</span>
        <h1>¿Cuánto cobrar por tu amigurumi?</h1>
        <p>Pon lo que gastaste y las horas que tejiste. Esta calculadora te da el costo real y el precio sugerido.</p>
      </div>
      <template #asoma>
        <div class="c-etiquetas" aria-hidden="true"><span>¿$30.000?</span><span>¿$60.000?</span></div>
        <img src="/nosotros/gatito.webp" alt="" width="560" height="556" class="c-gato">
      </template>
    </PortadaHilo>

    <div style="max-width:1060px;margin:0 auto;padding:0 22px 20px">
      <div class="c-grid" data-entra="hijos">
        <form class="c-form" @submit.prevent>
          <div class="c-fila" style="align-items:flex-end">
            <label>Moneda
              <select v-model="moneda"><option v-for="(x, k) in MONEDAS" :key="k" :value="k">{{ x.nombre }} ({{ k }})</option></select>
            </label>
            <button type="button" class="c-suave" @click="ejemplo">Ver un ejemplo</button>
          </div>

          <fieldset>
            <legend>🧶 Hilo</legend>
            <div v-for="(h, i) in f.hilos" :key="i" class="c-hilo">
              <label>Precio del ovillo<input v-model="h.precio" inputmode="decimal" placeholder="12.000"></label>
              <label>Gramos que trae<input v-model="h.gramos" inputmode="decimal" placeholder="100"></label>
              <label>Gramos que usaste<input v-model="h.usados" inputmode="decimal" placeholder="60"></label>
              <button v-if="f.hilos.length > 1" type="button" class="c-quitar" :aria-label="`Quitar hilo ${i + 1}`" @click="f.hilos.splice(i, 1)">Quitar</button>
            </div>
            <button type="button" class="c-suave" @click="f.hilos.push(hiloVacio())">+ Otro color</button>
          </fieldset>

          <fieldset>
            <legend>🧷 Otros materiales</legend>
            <div class="c-hilo">
              <label>Relleno<input v-model="f.relleno" inputmode="decimal" placeholder="2.000"></label>
              <label>Ojitos y detalles<input v-model="f.ojitos" inputmode="decimal" placeholder="500"></label>
              <label>Empaque<input v-model="f.empaque" inputmode="decimal" placeholder="1.500"></label>
            </div>
          </fieldset>

          <fieldset>
            <legend>⏰ Tu tiempo</legend>
            <div class="c-fila">
              <label>Horas de trabajo<input v-model="f.horas" inputmode="decimal" placeholder="5"></label>
              <label>Valor de tu hora<input v-model="f.valorHora" inputmode="decimal" placeholder="8.000"></label>
            </div>
            <p class="c-nota">¿No sabes cuánto vale? <NuxtLink to="/guias/cuanto-vale-tu-hora-de-tejido">Calcúlalo aquí</NuxtLink>.</p>
          </fieldset>

          <fieldset>
            <legend>➕ Porcentajes</legend>
            <div class="c-hilo">
              <label>Gastos (luz, agujas) %<input v-model="f.indirectos" inputmode="decimal"></label>
              <label>Tu ganancia %<input v-model="f.ganancia" inputmode="decimal"></label>
              <label>Comisión de venta %<input v-model="f.comision" inputmode="decimal"></label>
            </div>
          </fieldset>
        </form>

        <aside class="c-res" aria-live="polite">
          <p class="c-tit">Precio sugerido</p>
          <p class="c-precio">{{ listo ? plata(redondeado) : '—' }}</p>
          <p class="c-exacto">{{ listo ? `Exacto: ${plata(r.precio)}` : 'Llena los datos y aparece aquí.' }}</p>
          <dl>
            <div><dt>Materiales</dt><dd>{{ listo ? plata(r.materiales) : '—' }}</dd></div>
            <div><dt>Mano de obra</dt><dd>{{ listo ? plata(r.manoObra) : '—' }}</dd></div>
            <div><dt>Gastos</dt><dd>{{ listo ? plata(r.indirectos) : '—' }}</dd></div>
            <div class="c-total"><dt>Costo real</dt><dd>{{ listo ? plata(r.costo) : '—' }}</dd></div>
            <div><dt>Ganancia</dt><dd>{{ listo ? plata(r.ganancia) : '—' }}</dd></div>
            <div v-if="r.comision > 0"><dt>Comisión</dt><dd>{{ plata(r.comision) }}</dd></div>
          </dl>
          <p v-if="sinHoras" class="c-aviso">Todavía no estás cobrando tu tiempo. Agrega tus horas para ver el precio completo.</p>
          <button type="button" class="c-copiar" :disabled="!listo" @click="copiar">{{ copiado ? '¡Copiado!' : 'Copiar resultado' }}</button>
          <p class="c-app">¿Cansada de llenar esto cada vez? <NuxtLink to="/">NuditosCol</NuxtLink> guarda tus hilos y saca la cuenta sola.</p>
        </aside>
      </div>

      <div class="articulo" data-entra style="max-width:720px;margin:44px auto 0">
        <h2 style="margin-top:0">Cómo hace la cuenta</h2>
        <p class="formula">Precio = (materiales + horas × valor de tu hora + gastos) + ganancia</p>
        <ul>
          <li><strong>Materiales:</strong> del ovillo solo se cobra lo que usaste, según los gramos.</li>
          <li><strong>Mano de obra:</strong> tus horas por el valor de tu hora.</li>
          <li><strong>Gastos:</strong> un porcentaje para luz, agujas y transporte.</li>
          <li><strong>Ganancia:</strong> lo que queda para que tu negocio crezca.</li>
          <li><strong>Comisión:</strong> si vendes por una plataforma, el precio sube lo justo para que recibas lo mismo.</li>
        </ul>
        <p>¿Quieres ver un caso explicado? Lee <NuxtLink to="/guias/cuanto-cobrar-por-un-amigurumi">cuánto cobrar por un amigurumi, paso a paso</NuxtLink>.</p>
        <h2>Preguntas frecuentes</h2>
        <template v-for="[q, a] in FAQ" :key="q">
          <h3>{{ q }}</h3>
          <p style="margin-top:6px">{{ a }}</p>
        </template>
      </div>
    </div>
  </TiendaShell>
</template>

<style scoped>
.c-hero { max-width: 600px; margin: 0 auto; text-align: center; }
.c-gato { position: absolute; z-index: 2; right: calc(50% - 535px); bottom: 4px; width: 205px; height: auto; }
/* Etiquetas de precio colgadas del hilo del navbar: la duda de siempre. */
.c-etiquetas span { position: absolute; top: 118px; left: calc(50% - 480px); padding: 12px 18px 12px 34px; border-radius: 14px; background: #fff; font: 800 22px/1 'Baloo 2', Nunito, sans-serif; color: #A94F6D; transform-origin: 17px -118px; animation: mece 5s ease-in-out infinite; }
.c-etiquetas span::before { content: ''; position: absolute; left: 14px; bottom: calc(50% - 2px); width: 4px; height: 142px; border-radius: 4px; background: repeating-linear-gradient(#C06B86 0 5px, #E3A2B7 5px 8px); }
.c-etiquetas span::after { content: ''; position: absolute; left: 11px; top: calc(50% - 5px); width: 10px; height: 10px; border-radius: 50%; background: #C06B86; }
.c-etiquetas span + span { top: 216px; left: calc(50% - 540px); background: #F6D7E0; color: #7E3F55; transform-origin: 17px -222px; animation-delay: -2s; }
.c-etiquetas span + span::before { height: 246px; }
@keyframes mece { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
@media (prefers-reduced-motion: reduce) { .c-etiquetas span { animation: none; } }
@media (max-width: 1119px) { .c-etiquetas { display: none; } .c-hero { padding-bottom: 104px; } .c-gato { right: 0; left: 0; margin: 0 auto; width: 142px; } }
.c-grid { margin-top: 26px; display: grid; gap: 22px; align-items: start; }
@media (min-width: 860px) { .c-grid { grid-template-columns: 1.55fr 1fr; } .c-res { position: sticky; top: 92px; } }
.c-form { background: #fff; border: 1px solid #ECE3D6; border-radius: 26px; padding: clamp(18px, 3vw, 28px); display: grid; gap: 22px; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend { padding: 0; margin-bottom: 10px; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 19px; color: #4A443D; }
label { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; font-size: 13px; font-weight: 700; line-height: 1.25; color: #7d7368; }
input, select { width: 100%; padding: 12px 14px; border: 1.5px solid #ECE3D6; border-radius: 14px; background: #FDFAF5; font-size: 16px; font-weight: 700; color: #4A443D; }
input::placeholder { font-weight: 400; color: #C9BEB0; }
input:focus-visible, select:focus-visible { outline: 2px solid #C06B86; outline-offset: 1px; border-color: #C06B86; }
.c-fila { display: flex; gap: 12px; }
.c-hilo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px; }
@media (max-width: 480px) { .c-hilo { gap: 8px; } .c-hilo input { padding: 12px 10px; } }
.c-suave { padding: 11px 16px; border: 0; border-radius: 14px; background: #F6D7E0; color: #A34F6B; font-size: 14px; font-weight: 800; cursor: pointer; white-space: nowrap; }
.c-quitar { grid-column: 1 / -1; justify-self: end; border: 0; background: none; color: #A34F6B; font-size: 13px; font-weight: 700; cursor: pointer; }
.c-nota { margin: 8px 0 0; font-size: 14px; color: #7d7368; }
.c-nota a, .c-app a { color: #C06B86; font-weight: 800; }
.c-res { background: #4E7A4A; color: #EAF3E7; border-radius: 26px; padding: 26px; }
.c-tit { margin: 0; font-weight: 800; font-size: 15px; }
.c-precio { margin: 2px 0 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(38px, 5vw, 50px); line-height: 1.1; color: #fff; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.c-exacto { margin: 2px 0 0; font-size: 14px; color: #D5E6D0; }
dl { margin: 18px 0 0; font-size: 15px; }
dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid rgba(255, 255, 255, .18); }
dd { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
.c-total { font-weight: 800; color: #fff; }
.c-aviso { margin: 12px 0 0; padding: 10px 14px; border-radius: 14px; background: #FBE6D6; color: #8A4A26; font-size: 14px; font-weight: 700; }
.c-copiar { width: 100%; margin-top: 16px; padding: 13px; border: 0; border-radius: 16px; background: #fff; color: #4E7A4A; font-size: 15px; font-weight: 800; cursor: pointer; }
.c-copiar:disabled { opacity: .5; cursor: default; }
.c-app { margin: 14px 0 0; font-size: 14px; line-height: 1.5; }
.c-app a { color: #fff; text-decoration: underline; }
</style>
