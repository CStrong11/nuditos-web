<script setup lang="ts">
// Marco del panel admin. Se usa en la raíz del host admin, en /patron/*
// (tienda de patrones), /panel/opiniones, /panel/catalogo (por encargo) y /panel/blog.
// No es un layout de Nuxt para no tener que alternar layout por host.
const supabase = useSupabaseClient()

const route = useRoute()
const SECCIONES = [
  { a: '/', texto: '🧶 Patrones', publica: '/tienda-de-patrones', ver: 'Ver tienda' },
  { a: '/panel/opiniones', texto: '⭐ Opiniones', publica: '/tienda-de-patrones', ver: 'Ver tienda' },
  { a: '/panel/catalogo', texto: '🧸 Catálogo', publica: '/catalogo', ver: 'Ver catálogo' },
  { a: '/panel/blog', texto: '📝 Blog', publica: '/blog', ver: 'Ver blog' },
]
const seccion = computed(() => SECCIONES.find(s => s.a !== '/' && route.path.startsWith(s.a)) ?? SECCIONES[0]!)

// Lo público (tienda, catálogo y blog) vive en www.
const publicaUrl = computed(() => {
  const enProd = import.meta.server || location.hostname.endsWith('nuditoscol.com')
  return (enProd ? 'https://www.nuditoscol.com' : '') + seccion.value.publica
})

async function salir() {
  await supabase.auth.signOut()
  navigateTo('/login')
}
</script>

<template>
  <div class="min-h-screen bg-crema pb-16">
    <header class="sticky top-0 z-30 border-b border-borde bg-blanco/90 backdrop-blur">
      <div class="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <NuxtLink to="/" class="flex items-baseline gap-2">
          <span class="text-xl font-bold text-rosa">nuditoscol</span>
          <span class="rounded-full bg-rosa-pastel px-2 py-0.5 text-xs font-semibold text-rosa">admin</span>
        </NuxtLink>
        <nav class="flex items-center gap-1 text-sm">
          <a
            :href="publicaUrl"
            target="_blank"
            class="rounded-xl px-3 py-1.5 font-medium text-texto2 transition hover:text-rosa"
          >
            {{ seccion.ver }} ↗
          </a>
          <button
            class="rounded-xl px-3 py-1.5 font-medium text-texto2 transition hover:text-rosa"
            @click="salir"
          >
            Salir
          </button>
        </nav>
      </div>
      <nav class="mx-auto flex max-w-4xl overflow-x-auto px-2 sm:gap-1 sm:px-4 [scrollbar-width:none]" aria-label="Secciones">
        <NuxtLink
          v-for="s in SECCIONES" :key="s.a" :to="s.a"
          class="shrink-0 border-b-2 px-2 py-2 text-[13px] font-semibold sm:px-3 sm:text-sm transition"
          :class="s === seccion ? 'border-rosa text-rosa' : 'border-transparent text-texto2 hover:text-rosa'"
          :aria-current="s === seccion ? 'page' : undefined"
        >
          {{ s.texto }}
        </NuxtLink>
      </nav>
    </header>

    <main class="mx-auto max-w-4xl px-4 py-6">
      <slot />
    </main>
  </div>
</template>
