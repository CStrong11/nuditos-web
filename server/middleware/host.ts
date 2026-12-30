// Barrera por subdominio a nivel de servidor (detección de host fiable con
// x-forwarded-host, a diferencia de useRequestURL en SSR):
//   · app.nuditoscol.com   → la raíz "/" va a "/inicio".
//   · admin.nuditoscol.com → SOLO el panel (/, /patron/*, /panel/*, /sin-acceso) y las
//     rutas de auth; cualquier ruta de la app (p.ej. /inicio) se manda a "/".
//     Los assets y /api pasan siempre.
// Así el dominio admin NUNCA sirve la app, pase lo que pase en el cliente.

function esRutaPanelOAuth(path: string): boolean {
  // Assets y recursos internos (contienen "." o van bajo /_ o /api): pasar.
  if (path.startsWith('/_') || path.startsWith('/api') || path.includes('.')) return true
  // Rutas propias del panel.
  if (path === '/' || path.startsWith('/patron') || path.startsWith('/panel') || path === '/sin-acceso') return true
  // Auth compartida para poder iniciar sesión en el dominio admin.
  if (path === '/login' || path === '/confirm' || path === '/verificado') return true
  return false
}

function esPaginaFija(path: string): boolean {
  return ['/', '/en', '/pt', '/fr', '/calculadora-precio-amigurumi', '/guias', '/sobre-nosotros'].includes(path)
    || GUIAS.some((g) => path === `/guias/${g.slug}`)
}

export default defineEventHandler((event) => {
  const host = getRequestHost(event, { xForwardedHost: true })
  const path = getRequestURL(event).pathname

  // La app y el panel no deben indexarse en buscadores (solo el landing/tienda).
  if (host === 'app.nuditoscol.com' || host === 'admin.nuditoscol.com') {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  }

  // Páginas públicas pero privadas de cada persona: fuera de los buscadores.
  if (/^\/(login|confirm|verificado|descargar|opinar|tienda-de-patrones\/gracias)(\/|$)/.test(path)) {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  }

  // Páginas iguales para todo el mundo: la red de Vercel guarda una copia para
  // que carguen al instante. NUNCA con sesión: el HTML llevaría datos de la
  // usuaria. Y solo en www, porque "/" es otra página en app. y admin.
  if (host === 'www.nuditoscol.com' && esPaginaFija(path) && !(getHeader(event, 'cookie') ?? '').includes('sb-')) {
    setResponseHeader(event, 'Vercel-CDN-Cache-Control', 'max-age=3600, stale-while-revalidate=86400')
  }

  if (host === 'app.nuditoscol.com') {
    if (path === '/') return sendRedirect(event, '/inicio', 302)
    return
  }

  if (host === 'admin.nuditoscol.com') {
    if (!esRutaPanelOAuth(path)) return sendRedirect(event, '/', 302)
  }
})
