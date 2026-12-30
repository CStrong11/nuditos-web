import { FOTO_ANCHOS } from './shared/utils/fotos'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxtjs/supabase', '@nuxtjs/tailwindcss', '@vite-pwa/nuxt', '@vercel/analytics/nuxt'],
  css: ['~/assets/css/tema.css', 'driver.js/dist/driver.css', '~/assets/css/tour.css', '~/assets/css/entradas.css', '~/assets/css/app.css'],
  // La raíz "/" es el landing público; la app vive en "/inicio".
  // Enlaces viejos a /landing redirigen a la raíz.
  routeRules: {
    '/landing': { redirect: '/' },
  },
  // Secretos solo del servidor. Se leen de las variables de entorno de Vercel
  // (sin prefijo NUXT_), capturadas en el build.
  runtimeConfig: {
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    lemonsqueezyApiKey: process.env.LEMONSQUEEZY_API_KEY || '',
    lemonsqueezyWebhookSecret: process.env.LEMONSQUEEZY_WEBHOOK_SECRET || '',
    lemonsqueezyStoreId: process.env.LEMONSQUEEZY_STORE_ID || '',
    lemonsqueezyVariantMensual: process.env.LEMONSQUEEZY_VARIANT_MENSUAL || '',
    lemonsqueezyVariantTrimestral: process.env.LEMONSQUEEZY_VARIANT_TRIMESTRAL || '',
    lemonsqueezyVariantSemestral: process.env.LEMONSQUEEZY_VARIANT_SEMESTRAL || '',
    lemonsqueezyVariantAnual: process.env.LEMONSQUEEZY_VARIANT_ANUAL || '',
    // Tienda de patrones: un producto "Single payment" cuyo precio se fija por
    // checkout con custom_price (el cliente no lo puede cambiar). NO usar PWYW.
    lemonsqueezyVariantPatron: process.env.LEMONSQUEEZY_VARIANT_PATRON || '',
    // Resend: envío de correos transaccionales (entrega del PDF).
    resendApiKey: process.env.RESEND_API_KEY || '',
    // Firma de los avisos de Resend (webhook «inbox.email.received»).
    resendWebhookSecret: process.env.RESEND_WEBHOOK_SECRET || '',
    // Protege el cron de entrega de preventas (Fase 3).
    cronSecret: process.env.CRON_SECRET || '',
    // Base pública para armar enlaces en los correos.
    public: {
      // Solo en Vercel existe /_vercel/image; en local se usan las originales.
      fotosVercel: !!process.env.VERCEL,
      sitioUrl: process.env.NUXT_PUBLIC_SITIO_URL || 'https://www.nuditoscol.com',
    },
  },
  // Fotos de la tienda y el catálogo: Vercel las achica y convierte a WebP.
  nitro: {
    vercel: {
      config: {
        version: 3,
        images: {
          sizes: FOTO_ANCHOS,
          domains: process.env.SUPABASE_URL ? [new URL(process.env.SUPABASE_URL).hostname] : [],
          formats: ['image/webp'],
          minimumCacheTTL: 60 * 60 * 24 * 31,
        },
      },
    },
  },
  supabase: {
    // Sin tipos generados por ahora; se pueden generar luego con `supabase gen types`.
    types: false,
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      // Solo estas pantallas piden sesión. Todo lo demás es público y una
      // dirección que no existe responde 404 (antes mandaba al login, y los
      // buscadores no podían saber que la página no existía). El panel admin
      // lo controla el middleware global host-isolation.
      // OJO: al crear una pantalla privada nueva, agregarla aquí.
      include: ['/inicio*', '/hilos*', '/insumos*', '/proyectos*', '/resumen*', '/perfil*', '/plan*', '/lanacoins*', '/registrar*'],
    },
  },
  app: {
    // Animaciones en app/assets/css/entradas.css. La duración va escrita porque lo
    // que se anima son los hijos de la página, no la página misma.
    pageTransition: { name: 'pag', mode: 'out-in', duration: { leave: 130, enter: 600 } },
    head: {
      title: 'NuditosCol — tu inventario de hilos',
      htmlAttrs: { lang: 'es' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        // Abrir en pantalla completa al añadir a inicio (estándar + iOS)
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'NuditosCol' },
        { name: 'theme-color', content: '#FBF6EE' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
    },
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      id: '/',
      name: 'NuditosCol — tu inventario de hilos',
      short_name: 'NuditosCol',
      description: 'Inventario de hilos, proyectos de tejido y gastos',
      lang: 'es',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      background_color: '#FBF6EE',
      theme_color: '#FBF6EE',
      icons: [
        { src: '/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      // Cachea los assets del build; en SSR la HTML se pide a la red (sin
      // navigateFallback, que apuntaba a "/" no precacheada y rompía el SW).
      globPatterns: ['**/*.{js,css,png,svg,ico}'],
    },
  },
})
