<script setup lang="ts">
const props = defineProps<{ producto?: FilaCatalogo }>()
const supabase = useSupabaseClient()
const p = props.producto

const form = reactive({
  titulo: p?.titulo ?? '',
  descripcion: p?.descripcion ?? '',
  categoria: p?.categoria ?? '',
  precio: p?.precio != null ? pesos(Number(p.precio)).slice(1) : '',
  precio_desde: p?.precio_desde ?? false,
  tamano: p?.tamano ?? '',
  tiempo_estimado: p?.tiempo_estimado ?? '',
  estado: p?.estado ?? 'publicado',
  destacado: p?.destacado ?? false,
})
const aCotizar = ref(p ? p.precio == null : false)

const ESTADOS = [
  { id: 'borrador', label: 'Borrador', ayuda: 'Solo tú lo ves' },
  { id: 'publicado', label: 'Publicado', ayuda: 'Se puede pedir' },
  { id: 'archivado', label: 'Archivado', ayuda: 'Fuera del catálogo' },
] as const

// Se escribe "45000" y se ve "45.000".
const precioNumero = computed(() => Number(form.precio.replace(/\D/g, '')) || 0)
function alEscribirPrecio(e: Event) {
  const n = Number((e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9))
  form.precio = n ? pesos(n).slice(1) : ''
  ;(e.target as HTMLInputElement).value = form.precio
}

// --- Fotos: la primera es la portada ---
interface Foto { id: string, path?: string, archivo?: File, vista: string }
const fotos = ref<Foto[]>((p?.fotos ?? []).map(path => ({
  id: path, path, vista: supabase.storage.from('catalogo').getPublicUrl(path).data.publicUrl,
})))
function agregar(e: Event) {
  const input = e.target as HTMLInputElement
  for (const archivo of Array.from(input.files ?? [])) {
    fotos.value.push({ id: crypto.randomUUID(), archivo, vista: URL.createObjectURL(archivo) })
  }
  input.value = ''
}
function quitar(i: number) {
  const [f] = fotos.value.splice(i, 1)
  if (f?.archivo) URL.revokeObjectURL(f.vista)
}
function hacerPortada(i: number) {
  fotos.value.unshift(...fotos.value.splice(i, 1))
}

const guardando = ref(false)
const error = ref<string | null>(null)

async function guardar() {
  error.value = null
  if (!form.titulo.trim()) { error.value = 'Ponle un nombre al producto'; return }
  if (!aCotizar.value && !precioNumero.value) { error.value = 'Escribe el precio o marca "Precio a cotizar"'; return }
  if (form.estado === 'publicado' && !fotos.value.length) { error.value = 'Para publicarlo sube al menos una foto'; return }

  guardando.value = true
  const id = p?.id ?? crypto.randomUUID()
  const subidas: string[] = []
  try {
    // Primero las fotos y luego la fila: si algo falla, no queda un producto a medias.
    const rutas: string[] = []
    for (const f of fotos.value) {
      if (f.path) { rutas.push(f.path); continue }
      const foto = await reducirFoto(f.archivo!)
      const path = `${id}/${crypto.randomUUID()}.${extension(foto)}`
      const { error: e } = await supabase.storage.from('catalogo').upload(path, foto, { contentType: foto.type || 'image/jpeg', cacheControl: '31536000' })
      if (e) throw e
      subidas.push(path)
      rutas.push(path)
    }

    const fila: Record<string, unknown> = {
      titulo: form.titulo.trim(),
      descripcion: form.descripcion.trim() || null,
      categoria: form.categoria.trim() || null,
      precio: aCotizar.value ? null : precioNumero.value,
      precio_desde: !aCotizar.value && form.precio_desde,
      tamano: form.tamano.trim() || null,
      tiempo_estimado: form.tiempo_estimado.trim() || null,
      estado: form.estado,
      destacado: form.destacado,
      fotos: rutas,
    }
    const consulta = p
      ? supabase.from('catalogo').update(fila as never).eq('id', id)
      : supabase.from('catalogo').insert({ ...fila, id, slug: await slugUnico(supabase, 'catalogo', slugify(form.titulo) || 'producto') } as never)
    // `select` confirma que se escribió: sin permiso, un update no da error.
    const { data, error: e } = await consulta.select('id')
    if (e) throw e
    if (!data?.length) throw new Error('No se guardó. Cierra sesión y vuelve a entrar.')

    const sobrantes = (p?.fotos ?? []).filter(x => !rutas.includes(x))
    if (sobrantes.length) await supabase.storage.from('catalogo').remove(sobrantes)
    clearNuxtData(`admin-catalogo-${id}`)
    await navigateTo('/panel/catalogo')
  } catch (e: any) {
    if (subidas.length) await supabase.storage.from('catalogo').remove(subidas)
    error.value = e.message ?? 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'
    guardando.value = false
  }
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="guardar">
    <!-- Fotos -->
    <div class="rounded-2xl border border-borde bg-blanco p-4">
      <p class="font-semibold">Fotos</p>
      <p class="mb-3 mt-1 text-xs text-texto2">La primera es la portada. Toca otra para ponerla de primera.</p>
      <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
        <div v-for="(f, i) in fotos" :key="f.id" class="relative aspect-square overflow-hidden rounded-xl border" :class="i === 0 ? 'border-rosa' : 'border-borde'">
          <button type="button" class="block h-full w-full" :disabled="i === 0" :aria-label="i === 0 ? 'Portada' : 'Usar como portada'" @click="hacerPortada(i)">
            <img :src="f.vista" class="h-full w-full object-cover" alt="">
          </button>
          <span v-if="i === 0" class="absolute bottom-1 left-1 rounded-full bg-rosa px-2 py-0.5 text-[10px] font-semibold text-white">Portada</span>
          <button type="button" class="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-xs text-white" aria-label="Quitar foto" @click="quitar(i)">✕</button>
        </div>
        <label class="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-borde text-texto2">
          <span class="text-2xl leading-none">+</span>
          <span class="mt-1 text-[11px]">Agregar</span>
          <input type="file" accept="image/*" multiple class="hidden" @change="agregar">
        </label>
      </div>
    </div>

    <!-- Datos -->
    <div class="space-y-3">
      <input v-model="form.titulo" placeholder="Nombre (ej. Conejita con vestido)" maxlength="80" class="campo">
      <textarea v-model="form.descripcion" rows="4" placeholder="Descripción: cómo es, materiales, qué se puede personalizar (colores, nombre, ropa)…" class="campo" />
      <input v-model="form.categoria" placeholder="Categoría (ej. Amigurumis, Llaveros, Ramos)" maxlength="40" class="campo">
      <div class="grid gap-3 sm:grid-cols-2">
        <input v-model="form.tamano" placeholder="Tamaño (ej. 18 cm de alto)" maxlength="60" class="campo">
        <input v-model="form.tiempo_estimado" placeholder="Tiempo aprox. (ej. 8 a 10 días)" maxlength="60" class="campo">
      </div>
    </div>

    <!-- Precio -->
    <div class="rounded-2xl border border-borde bg-blanco p-4">
      <p class="mb-3 font-semibold">Precio <span class="text-xs font-normal text-texto2">(pesos colombianos)</span></p>
      <template v-if="!aCotizar">
        <div class="flex items-center rounded-xl border border-borde bg-blanco px-3 focus-within:border-rosa">
          <span class="text-texto2">$</span>
          <input :value="form.precio" inputmode="numeric" placeholder="45.000" aria-label="Precio en pesos" class="w-full bg-transparent py-2.5 pl-2 text-texto outline-none placeholder:text-texto2/60" @input="alEscribirPrecio">
        </div>
        <p v-if="precioNumero" class="mt-2 text-xs text-texto2">
          Para iniciar: <strong class="text-rosa">{{ pesos(repartirPago(precioNumero, 1).inicio) }}</strong> · Al entregar: <strong class="text-rosa">{{ pesos(repartirPago(precioNumero, 1).entrega) }}</strong>
        </p>
        <label class="mt-3 flex items-center gap-2 text-sm">
          <input v-model="form.precio_desde" type="checkbox" class="h-4 w-4 accent-rosa">
          <span class="font-medium">Mostrar como «Desde»</span>
          <span class="text-xs text-texto2">(si cambia según el pedido)</span>
        </label>
      </template>
      <label class="mt-3 flex items-center gap-2 text-sm">
        <input v-model="aCotizar" type="checkbox" class="h-4 w-4 accent-rosa">
        <span class="font-medium">Precio a cotizar</span>
        <span class="text-xs text-texto2">(se lo dices por WhatsApp)</span>
      </label>
    </div>

    <!-- Estado -->
    <div class="rounded-2xl border border-borde bg-blanco p-4">
      <p class="mb-3 font-semibold">Estado</p>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="s in ESTADOS" :key="s.id" type="button"
          class="rounded-xl border px-2 py-2 text-sm font-medium"
          :class="form.estado === s.id ? 'border-rosa bg-rosa-pastel text-rosa' : 'border-borde text-texto2'"
          @click="form.estado = s.id"
        >
          {{ s.label }}
          <span class="mt-0.5 block text-[10px] font-normal opacity-70">{{ s.ayuda }}</span>
        </button>
      </div>
      <label class="mt-4 flex items-center gap-2 text-sm">
        <input v-model="form.destacado" type="checkbox" class="h-4 w-4 accent-rosa">
        <span class="font-medium">Destacar</span>
        <span class="text-xs text-texto2">(sale de primero en el catálogo)</span>
      </label>
    </div>

    <p v-if="error" class="rounded-xl bg-rosa-pastel px-4 py-3 text-sm font-medium text-rosa">⚠️ {{ error }}</p>

    <div class="flex gap-3">
      <NuxtLink to="/panel/catalogo" class="flex-1 rounded-2xl border border-borde py-3 text-center font-semibold text-texto2">Cancelar</NuxtLink>
      <button type="submit" :disabled="guardando" class="flex-1 rounded-2xl bg-rosa py-3 font-semibold text-white disabled:opacity-40">
        {{ guardando ? 'Guardando…' : (p ? 'Guardar cambios' : 'Crear producto') }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.campo {
  @apply w-full rounded-xl border border-borde bg-blanco px-3 py-2.5 text-texto outline-none placeholder:text-texto2/60 focus:border-rosa;
}
</style>
