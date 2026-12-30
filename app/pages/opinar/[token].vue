<script setup lang="ts">
// Se llega desde el correo que pide la opinión. El token es el de la compra.
definePageMeta({ layout: false })
const { t } = useTiendaI18n()
const route = useRoute()
const token = route.params.token as string
useHead(() => ({ title: `${t.value.oTit} — NuditosCol`, meta: [{ name: 'robots', content: 'noindex, nofollow' }] }))

interface Datos {
  patron: { titulo: string; slug: string; thumbnail_path: string | null }
  puede: boolean
  opinion: { nombre: string; estrellas: number; comentario: string | null } | null
}
const pedir = <T,>(body: object) => $fetch<T>('/api/tienda/opinion', { method: 'POST', body: { token, ...body } })

const datos = ref<Datos | null>(null)
const estado = ref<'cargando' | 'invalido' | 'caido' | 'form' | 'gracias' | 'baja' | 'bajaLista'>('cargando')
const estrellas = ref(0)
const nombre = ref('')
const comentario = ref('')
const enviando = ref(false)
const error = ref('')

const titulo = computed(() => ({
  cargando: t.value.oTit, form: t.value.oTit, caido: t.value.errCompra, invalido: t.value.oInvalidoTit,
  gracias: t.value.oGraciasTit, baja: t.value.oBajaTit, bajaLista: t.value.oBajaLista,
})[estado.value])

async function cargar() {
  estado.value = 'cargando'
  try {
    const d = await pedir<Datos>({ accion: 'ver' })
    datos.value = d
    if (d.opinion) {
      estrellas.value = d.opinion.estrellas
      nombre.value = d.opinion.nombre
      comentario.value = d.opinion.comentario ?? ''
    }
    estado.value = route.query.baja ? 'baja' : d.puede ? 'form' : 'invalido'
  } catch (e: any) {
    estado.value = e?.statusCode === 404 ? 'invalido' : 'caido'
  }
}
onMounted(cargar)

async function enviar() {
  error.value = !estrellas.value ? t.value.oErrEstrellas : nombre.value.trim().length < 2 ? t.value.oErrNombre : ''
  if (error.value || enviando.value) return
  enviando.value = true
  try {
    await pedir({ accion: 'guardar', estrellas: estrellas.value, nombre: nombre.value, comentario: comentario.value })
    estado.value = 'gracias'
    scrollTo(0, 0)
  } catch (e: any) {
    const campo = e?.data?.data?.campo
    error.value = campo === 'enlace' ? t.value.oErrEnlace : campo === 'nombre' ? t.value.oErrNombre : t.value.errCompra
  } finally {
    enviando.value = false
  }
}
async function darBaja() {
  error.value = ''
  enviando.value = true
  try {
    await pedir({ accion: 'baja' })
    estado.value = 'bajaLista'
  } catch {
    error.value = t.value.errCompra
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <TiendaShell>
    <PortadaHilo :color="estado === 'gracias' ? '#DCEDD8' : '#F6D7E0'">
      <div class="o-hero">
        <div v-if="datos?.patron.thumbnail_path && (estado === 'form' || estado === 'gracias')" class="o-foto">
          <FotoLiviana bucket="patrones-thumbs" :path="datos.patron.thumbnail_path" :alt="datos.patron.titulo" tamanos="132px" />
        </div>
        <span v-if="datos && (estado === 'form' || estado === 'gracias')" class="ph-chip">{{ datos.patron.titulo }}</span>
        <h1 :role="estado === 'gracias' || estado === 'bajaLista' ? 'status' : undefined">{{ titulo }}</h1>
        <p v-if="estado === 'cargando'">{{ t.momento }}</p>
        <p v-else-if="estado === 'gracias'">{{ t.oGraciasTxt }}</p>
        <p v-else-if="estado === 'invalido'">{{ t.oInvalidoTxt }}</p>
        <p v-else-if="estado === 'baja'">{{ t.oBajaTxt }}</p>

        <Estrellas v-if="estado === 'gracias'" :valor="estrellas" :tam="34" class="o-dadas" />
        <p v-if="estado === 'baja' && error" class="error" role="alert">{{ error }}</p>
        <div v-if="estado !== 'form' && estado !== 'cargando'">
          <button v-if="estado === 'caido'" class="principal" type="button" @click="cargar">{{ t.oReintentar }}</button>
          <button v-else-if="estado === 'baja'" class="principal" type="button" :disabled="enviando" @click="darBaja">{{ t.oBajaBtn }}</button>
          <NuxtLink v-else-if="estado === 'gracias' && datos" class="principal" :to="`/tienda-de-patrones/${datos.patron.slug}#opiniones`">{{ t.oVer }}</NuxtLink>
          <NuxtLink v-else class="principal" to="/tienda-de-patrones">{{ t.graciasBtn }}</NuxtLink>
        </div>
      </div>
      <template #asoma>
        <div class="o-asoma" aria-hidden="true">
          <img src="/personajes/pinguino-rosa.svg" alt="" width="340" height="268" class="a-rosa">
          <img src="/personajes/pinguino-azul.svg" alt="" width="340" height="268" class="a-azul">
          <img src="/personajes/abejita.svg" alt="" width="330" height="302" class="a-abeja">
        </div>
      </template>
    </PortadaHilo>

    <form v-if="estado === 'form' && datos" novalidate @submit.prevent="enviar">
      <fieldset>
        <legend>{{ t.oEstrellas }}</legend>
        <div class="notas">
          <label v-for="n in 5" :key="n" :class="{ llena: n <= estrellas }">
            <input v-model="estrellas" type="radio" name="estrellas" :value="n" :aria-label="`${n} / 5`">
            <span aria-hidden="true">★</span>
          </label>
        </div>
      </fieldset>

      <label class="campo">{{ t.oNombre }}
        <input v-model="nombre" type="text" maxlength="40" autocomplete="given-name" :placeholder="t.oNombreEj">
      </label>
      <label class="campo">{{ t.oComentario }}
        <textarea v-model="comentario" rows="5" maxlength="600" :placeholder="t.oComentarioEj" />
      </label>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="principal" type="submit" :disabled="enviando">{{ enviando ? t.momento : datos.opinion ? t.oCambiar : t.oPublicar }}</button>
      <p class="aviso">{{ t.oAviso }} <NuxtLink to="/privacidad">{{ t.oPrivacidad }}</NuxtLink></p>
    </form>
    <div v-else class="o-aire" />
  </TiendaShell>
</template>

<style scoped>
.o-hero { max-width: 600px; margin: 0 auto; text-align: center; }
.o-hero h1 { font-size: clamp(32px, 4.8vw, 50px); }
.o-hero .ph-chip { max-width: 100%; }
.o-foto { width: 132px; margin: 0 auto 18px; padding: 7px; background: #fff; border-radius: 26px; rotate: -4deg; box-shadow: 0 16px 28px -18px rgba(74, 68, 61, .55); }
.o-foto :deep(img) { display: block; width: 100%; aspect-ratio: 1; border-radius: 20px; object-fit: cover; }
.o-dadas { margin-top: 18px; }
.o-asoma img { position: absolute; height: auto; }
.a-rosa { left: calc(50% - 500px); bottom: 12px; width: 168px; }
.a-azul { right: calc(50% - 480px); bottom: 10px; width: 156px; }
.a-abeja { right: calc(50% - 560px); bottom: 190px; width: 140px; transform: rotate(-8deg) scaleX(-1); }
.o-aire { height: clamp(40px, 8vw, 90px); }
form { width: calc(100% - 44px); max-width: 600px; margin: 14px auto 70px; background: #fff; border: 1px solid #ECE3D6; border-radius: 28px; padding: clamp(22px, 4vw, 34px); box-shadow: 0 22px 40px -34px rgba(74, 68, 61, .6); }
fieldset { margin: 0; padding: 0; border: 0; min-width: 0; text-align: center; }
legend { width: 100%; font-family: 'Baloo 2', Nunito, sans-serif; font-size: 22px; line-height: 1.2; }
legend, .campo { padding: 0; font-weight: 800; color: #4A443D; }
.notas { display: flex; justify-content: center; gap: clamp(2px, 1vw, 8px); margin-top: 8px; }
.notas label { position: relative; width: 54px; height: 54px; display: grid; place-items: center; border-radius: 16px; font-size: 46px; line-height: 1; color: #E5DACB; cursor: pointer; transition: transform .18s cubic-bezier(.3, 1.6, .5, 1), color .15s ease; }
.notas .llena { color: #E0A33A; }
@media (hover: hover) {
  .notas label:hover { transform: scale(1.12) rotate(-6deg); }
  .notas:hover label:not(.llena):has(~ label:hover), .notas label:not(.llena):hover { color: #EFCB8B; }
}
.notas input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.notas label:has(input:focus-visible) { outline: 2px solid #C06B86; }
.campo { display: block; margin-top: 22px; font-size: 15px; }
.campo input, .campo textarea { display: block; margin-top: 8px; width: 100%; padding: 13px 16px; border: 1.5px solid #ECE3D6; border-radius: 14px; background: #FDFAF5; font: inherit; font-size: 16px; font-weight: 400; color: #4A443D; resize: vertical; }
.campo input:focus, .campo textarea:focus { outline: none; border-color: #C06B86; }
.error { margin: 16px 0 0; font-size: 15px !important; font-weight: 700; color: #B3362A !important; }
.principal { display: inline-block; margin-top: 24px; padding: 15px 28px; border: 0; border-radius: 18px; background: #C06B86; color: #fff; font-size: 16px; font-weight: 800; cursor: pointer; box-shadow: 0 14px 26px -12px rgba(192, 107, 134, .85); transition: transform .18s ease; }
.principal:hover { transform: translateY(-2px); }
.principal:disabled { opacity: .5; cursor: default; transform: none; }
form .principal { width: 100%; }
.aviso { margin: 14px 0 0; font-size: 13px; line-height: 1.5; text-align: center; color: #7d7368; }
.aviso a { color: #A94F6D; text-decoration: underline !important; }
@media (max-width: 1179px) {
  .o-hero { padding-bottom: 104px; }
  .a-rosa { left: 12%; width: 118px; }
  .a-azul { right: 14%; width: 110px; }
  .a-abeja { right: 40%; width: 96px; bottom: 66px; }
}
@media (max-width: 599px) {
  .o-hero { padding-bottom: 84px; }
  .a-rosa { left: 5%; width: 100px; }
  .a-azul { right: 5%; width: 96px; }
  .a-abeja { right: 39%; width: 80px; bottom: 60px; }
}
</style>
