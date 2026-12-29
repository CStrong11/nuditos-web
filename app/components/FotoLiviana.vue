<script setup lang="ts">
// Foto pública de Supabase servida en el tamaño justo y en WebP por la red de
// Vercel. Si esa versión falla (o en local), muestra la original.
const props = withDefaults(defineProps<{
  bucket: 'patrones-thumbs' | 'catalogo' | 'blog'
  path: string
  alt?: string
  tamanos?: string // atributo `sizes`: cuánto ocupa en pantalla
  prioridad?: boolean // la foto principal de la página
}>(), { alt: '', tamanos: '300px' })

const supabase = useSupabaseClient()
const original = computed(() => supabase.storage.from(props.bucket).getPublicUrl(props.path).data.publicUrl)

const { public: { fotosVercel } } = useRuntimeConfig()
const fallo = ref(false)
watch(() => props.path, () => { fallo.value = false })
const version = (w: number) => `/_vercel/image?url=${encodeURIComponent(original.value)}&w=${w}&q=75`
const liviana = computed(() => fotosVercel && !fallo.value)

// El error pudo ocurrir antes de que Vue estuviera listo para escucharlo.
const img = ref<HTMLImageElement | null>(null)
onMounted(() => { if (liviana.value && img.value?.complete && !img.value.naturalWidth) fallo.value = true })
</script>

<template>
  <img
    ref="img"
    :key="String(liviana)"
    :sizes="liviana ? tamanos : undefined"
    :srcset="liviana ? FOTO_ANCHOS.map(w => `${version(w)} ${w}w`).join(', ') : undefined"
    :src="liviana ? version(640) : original"
    :alt="alt"
    :loading="prioridad ? 'eager' : 'lazy'"
    :fetchpriority="prioridad ? 'high' : undefined"
    decoding="async"
    @error="fallo = true"
  >
</template>
