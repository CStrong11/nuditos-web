<script setup lang="ts">
import '~/assets/css/articulo.css'

const props = defineProps<{ articulo?: FilaBlog }>()
const supabase = useSupabaseClient()
const { public: { fotosVercel } } = useRuntimeConfig()

const fila = ref<FilaBlog | undefined>(props.articulo)
const id = props.articulo?.id ?? crypto.randomUUID()
const form = reactive({
  titulo: fila.value?.titulo ?? '',
  titulo_seo: fila.value?.titulo_seo ?? '',
  descripcion: fila.value?.descripcion ?? '',
  contenido: fila.value?.contenido ?? '',
  portada: fila.value?.portada ?? null as string | null,
  portada_alt: fila.value?.portada_alt ?? '',
})
const publicado = computed(() => fila.value?.estado === 'publicado')

function cargar(b: Borrador) {
  if (form.contenido.trim() && !confirm('Ya hay un texto escrito. ¿Reemplazarlo por este borrador?')) return
  Object.assign(form, b)
}
defineExpose({ cargar })

// --- Cambios sin guardar: se avisa antes de salir ---
const guardado = ref(JSON.stringify(form))
const pendiente = computed(() => JSON.stringify(form) !== guardado.value)
onBeforeRouteLeave(() => !pendiente.value || confirm('Tienes cambios sin guardar. ¿Salir de todas formas?'))
function alCerrar(e: BeforeUnloadEvent) { if (pendiente.value) e.preventDefault() }
onMounted(() => window.addEventListener('beforeunload', alCerrar))
onBeforeUnmount(() => window.removeEventListener('beforeunload', alCerrar))

// --- Fotos: se suben de una vez, porque el texto necesita su dirección ---
const error = ref<string | null>(null)
const subiendo = ref(false)
const urlPublica = (path: string) => supabase.storage.from('blog').getPublicUrl(path).data.publicUrl

async function subir(e: Event): Promise<string | null> {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  if (!archivo) return null
  error.value = null
  subiendo.value = true
  try {
    const foto = await reducirFoto(archivo)
    const path = `${id}/${crypto.randomUUID()}.${extension(foto)}`
    const { error: err } = await supabase.storage.from('blog').upload(path, foto, { contentType: foto.type || 'image/jpeg', cacheControl: '31536000' })
    if (err) throw err
    return path
  } catch (err: any) {
    error.value = `No se pudo subir la foto. ${err.message ?? 'Revisa tu conexión.'}`
    return null
  } finally {
    subiendo.value = false
  }
}
async function ponerPortada(e: Event) {
  form.portada = await subir(e) ?? form.portada
}
const pendientes = computed(() => fotosPendientes(form.contenido))
async function ponerFoto(e: Event, f: { marca: string, texto: string }) {
  const path = await subir(e)
  if (path) form.contenido = form.contenido.replace(f.marca, () => `![${f.texto || ALT_PENDIENTE}](${urlPublica(path)})`)
}
function quitarMarca(marca: string) {
  form.contenido = form.contenido.replace(marca, () => '').replace(/\n{3,}/g, '\n\n')
}
const editor = ref<HTMLTextAreaElement | null>(null)
async function insertarFoto(e: Event) {
  const pos = editor.value?.selectionStart ?? form.contenido.length
  const path = await subir(e)
  if (!path) return
  const antes = `${form.contenido.slice(0, pos).trimEnd()}\n\n![`
  form.contenido = `${antes}${ALT_PENDIENTE}](${urlPublica(path)})\n\n${form.contenido.slice(pos).trimStart()}`
  await nextTick()
  // Queda seleccionada la descripción, lista para escribirla.
  editor.value?.focus()
  editor.value?.setSelectionRange(antes.length, antes.length + ALT_PENDIENTE.length)
}

// --- Vista previa ---
const vista = ref(false)
const html = ref('')
async function verVista() {
  html.value = await htmlArticulo(form.contenido, fotosVercel, true)
  vista.value = true
}

// --- Revisión antes de publicar ---
const faltantes = computed(() => [
  !form.titulo.trim() && 'el título',
  !form.descripcion.trim() && 'la descripción para Google',
  !form.portada && 'la foto de portada',
  form.portada && !form.portada_alt.trim() && 'describir la foto de portada',
  form.contenido.trim().length < 300 && 'el texto (está vacío o muy corto)',
  pendientes.value.length && `${pendientes.value.length === 1 ? 'una foto' : `${pendientes.value.length} fotos`} que pide el texto`,
  form.contenido.includes(ALT_PENDIENTE) && 'describir una foto del texto',
  /\[CONFIRMAR/i.test(form.contenido) && 'resolver los datos marcados con [CONFIRMAR]',
].filter(Boolean) as string[])

// --- Guardar ---
const guardando = ref(false)
// Al crear, la página cambia a la de edición: el aviso viaja con ella.
const aviso = useState<string | null>('blog-aviso', () => null)
const listo = ref(aviso.value)
aviso.value = null

async function guardar(estado: FilaBlog['estado']) {
  error.value = listo.value = null
  if (!form.titulo.trim()) { error.value = 'Ponle un título al artículo'; return }
  if (estado === 'publicado' && faltantes.value.length) { error.value = `Para publicarlo falta: ${faltantes.value.join(', ')}.`; return }

  guardando.value = true
  try {
    const antes = fila.value
    const datos: Record<string, unknown> = {
      titulo: form.titulo.trim(),
      titulo_seo: form.titulo_seo.trim() || null,
      descripcion: form.descripcion.trim() || null,
      contenido: form.contenido.trim(),
      portada: form.portada,
      portada_alt: form.portada_alt.trim() || null,
      estado,
      publicado_en: antes?.publicado_en ?? (estado === 'publicado' ? new Date().toISOString() : null),
    }
    // La dirección sigue al título hasta la primera publicación; después no
    // cambia, para no romper los enlaces ni lo que Google ya conoce.
    const base = slugify(form.titulo) || 'articulo'
    if (!antes || (!antes.publicado_en && base !== slugify(antes.titulo))) datos.slug = await slugUnico(supabase, 'blog', base)

    const consulta = antes
      ? supabase.from('blog').update(datos as never).eq('id', id)
      : supabase.from('blog').insert({ ...datos, id } as never)
    // `select` confirma que se escribió: sin permiso, un update no da error.
    const { data, error: e } = await consulta.select('*')
    if (e) throw e
    if (!data?.length) throw new Error('No se guardó. Cierra sesión y vuelve a entrar.')

    fila.value = data[0] as FilaBlog
    guardado.value = JSON.stringify(form)
    // La página de edición guarda una copia: se actualiza sin desmontar el formulario.
    useNuxtData(`admin-blog-${id}`).data.value = fila.value
    listo.value = estado === 'publicado' ? (antes?.estado === 'publicado' ? 'Cambios publicados' : '¡Publicado!') : 'Borrador guardado'
    if (!antes) aviso.value = listo.value
    if (!antes) await navigateTo(`/panel/blog/${id}`, { replace: true })
  } catch (e: any) {
    error.value = faltaTabla(e) ? 'Falta activar el blog: ejecuta supabase/blog.sql en Supabase.' : e.message ?? 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'
  } finally {
    guardando.value = false
  }
}

const direccion = computed(() => `/blog/${fila.value?.slug ?? (slugify(form.titulo) || '…')}`)
const verUrl = computed(() => (import.meta.client && !location.hostname.endsWith('nuditoscol.com') ? '' : 'https://www.nuditoscol.com') + direccion.value)
</script>

<template>
  <form class="space-y-5" @submit.prevent="guardar(publicado ? 'publicado' : 'borrador')">
    <label class="block text-sm font-semibold">
      Título
      <input v-model="form.titulo" maxlength="110" class="campo mt-1 text-lg">
    </label>

    <!-- Portada -->
    <div class="rounded-2xl border border-borde bg-blanco p-4">
      <p class="font-semibold">Foto de portada</p>
      <div class="mt-3 flex flex-col gap-3 sm:flex-row">
        <img v-if="form.portada" :src="urlPublica(form.portada)" alt="" class="aspect-[3/2] w-full rounded-xl object-cover sm:w-48">
        <div class="flex-1">
          <label class="inline-block cursor-pointer rounded-xl border border-rosa px-4 py-2 text-sm font-semibold text-rosa" :class="{ 'pointer-events-none opacity-40': subiendo }">
            {{ form.portada ? 'Cambiar foto' : '+ Subir foto' }}
            <input type="file" accept="image/*" class="hidden" @change="ponerPortada">
          </label>
          <label class="mt-3 block text-sm text-texto2">
            ¿Qué se ve en la foto?
            <input v-model="form.portada_alt" maxlength="140" placeholder="Ej. conejo amigurumi blanco junto a ovillos de algodón" class="campo mt-1">
          </label>
        </div>
      </div>
    </div>

    <!-- Fotos que pidió la IA -->
    <div v-if="pendientes.length" class="rounded-2xl bg-rosa-pastel p-4">
      <p class="font-semibold text-rosa">📷 Fotos que pide el texto ({{ pendientes.length }})</p>
      <div v-for="(f, i) in pendientes" :key="i + f.marca" class="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-blanco px-3 py-2">
        <span class="min-w-0 flex-1 basis-48 text-sm">{{ f.texto || 'Sin descripción' }}</span>
        <label class="cursor-pointer rounded-lg bg-rosa px-3 py-1.5 text-sm font-semibold text-white" :class="{ 'pointer-events-none opacity-40': subiendo }">
          Subir
          <input type="file" accept="image/*" class="hidden" @change="ponerFoto($event, f)">
        </label>
        <button type="button" class="px-2 py-1.5 text-sm font-medium text-texto2" @click="quitarMarca(f.marca)">Quitar</button>
      </div>
    </div>

    <!-- Texto -->
    <div>
      <div class="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
        <button type="button" class="pestana" :class="{ activa: !vista }" @click="vista = false">Escribir</button>
        <button type="button" class="pestana" :class="{ activa: vista }" @click="verVista">Vista previa</button>
        <label v-show="!vista" class="ml-auto cursor-pointer px-2 py-1.5 text-rosa" :class="{ 'pointer-events-none opacity-40': subiendo }">
          {{ subiendo ? 'Subiendo…' : '+ Insertar foto' }}
          <input type="file" accept="image/*" class="hidden" @change="insertarFoto">
        </label>
      </div>
      <template v-if="!vista">
        <textarea ref="editor" v-model="form.contenido" rows="22" aria-label="Texto del artículo" class="campo font-mono text-sm leading-relaxed" />
        <p class="mt-1 text-xs text-texto2">## Subtítulo · **negrita** · - lista · [texto](enlace) — {{ minutosLectura(form.contenido) }} min de lectura</p>
      </template>
      <!-- Sale de Markdown con el HTML desactivado (app/utils/blog.ts). -->
      <div v-else class="articulo articulo-blog rounded-2xl border border-borde bg-white p-5" v-html="html" />
    </div>

    <!-- Google -->
    <div class="rounded-2xl border border-borde bg-blanco p-4">
      <p class="font-semibold">Cómo se verá en Google</p>
      <div class="mt-3 rounded-xl bg-white p-3" style="border:1px solid #e5e0d8">
        <p class="break-all text-xs" style="color:#5f6368">www.nuditoscol.com{{ direccion }}</p>
        <p class="text-lg leading-snug" style="color:#1a0dab">{{ form.titulo_seo || form.titulo || 'Título' }} | NuditosCol</p>
        <p class="text-sm" style="color:#4d5156">{{ recortar(form.descripcion || 'Descripción…', 160) }}</p>
      </div>
      <label class="mt-3 block text-sm text-texto2">
        Título para Google <span class="text-xs">(opcional · {{ form.titulo_seo.length }} de 47)</span>
        <input v-model="form.titulo_seo" maxlength="80" :placeholder="form.titulo" class="campo mt-1">
      </label>
      <label class="mt-3 block text-sm text-texto2">
        Descripción <span class="text-xs">({{ form.descripcion.length }} de 160)</span>
        <textarea v-model="form.descripcion" rows="2" maxlength="220" class="campo mt-1" />
      </label>
    </div>

    <p v-if="!publicado && faltantes.length" class="text-sm text-texto2">Para publicar falta: {{ faltantes.join(', ') }}.</p>
    <p v-else-if="!publicado" class="text-sm text-texto2">Antes de publicar, léelo completo: la IA puede equivocarse en medidas, precios o pasos.</p>
    <p v-if="error" role="alert" class="rounded-xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">⚠️ {{ error }}</p>
    <p v-else-if="listo && !pendiente" role="status" class="rounded-xl bg-verde-bg px-4 py-3 text-sm font-medium text-verde-text">
      ✓ {{ listo }}<template v-if="publicado"> · <a :href="verUrl" target="_blank" class="underline">Ver en la página</a></template>
    </p>

    <div class="flex flex-wrap gap-3">
      <button type="button" :disabled="guardando || subiendo" class="flex-1 rounded-2xl border border-borde py-3 font-semibold text-texto2 disabled:opacity-40" @click="guardar('borrador')">
        {{ publicado ? 'Pasar a borrador' : 'Guardar borrador' }}
      </button>
      <button type="button" :disabled="guardando || subiendo" class="flex-1 rounded-2xl bg-rosa py-3 font-semibold text-white disabled:opacity-40" @click="guardar('publicado')">
        {{ guardando ? 'Guardando…' : (publicado ? 'Guardar cambios' : 'Publicar') }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.campo {
  @apply w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 font-normal text-texto outline-none placeholder:text-texto2/60 focus:border-rosa;
}
.pestana { @apply rounded-xl px-3 py-1.5 text-texto2; }
.activa { @apply bg-rosa-pastel text-rosa; }
</style>
