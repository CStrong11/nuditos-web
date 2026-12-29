import { supabaseAdmin } from '../utils/admin'

// Sitemap dinámico: páginas fijas de la landing/legal + los patrones
// publicados de la tienda (para que Google los indexe a medida que salen).
const SITIO = 'https://www.nuditoscol.com'
const ESTATICAS = ['/', '/en', '/pt', '/fr', '/calculadora-precio-amigurumi', '/tienda-de-patrones', '/guias', '/sobre-nosotros', '/ayuda', '/terminos', '/privacidad', '/reembolsos']

export default defineEventHandler(async (event) => {
  let patrones: Array<{ slug: string; actualizado_en: string | null }> = []
  try {
    const { data } = await supabaseAdmin()
      .from('patrones')
      .select('slug, actualizado_en')
      .in('estado', ['publicado', 'preventa'])
    patrones = data ?? []
  } catch {
    // Sin service key (local) o error: devolvemos solo las estáticas.
  }

  // Si la tabla aún no existe, el cliente devuelve error (no lanza) y queda vacío.
  let catalogo: Array<{ slug: string; actualizado_en: string | null }> = []
  try {
    const { data } = await supabaseAdmin().from('catalogo').select('slug, actualizado_en').eq('estado', 'publicado')
    catalogo = data ?? []
  } catch { /* sin service key (local) */ }

  let blog: Array<{ slug: string; actualizado_en: string | null }> = []
  try {
    const { data } = await supabaseAdmin().from('blog').select('slug, actualizado_en').eq('estado', 'publicado')
    blog = data ?? []
  } catch { /* sin service key (local) */ }

  const urls = [
    ...ESTATICAS.map((p) => ({ loc: SITIO + p, lastmod: null as string | null })),
    ...GUIAS.map((g) => ({ loc: `${SITIO}/guias/${g.slug}`, lastmod: g.fecha as string | null })),
    ...patrones.map((p) => ({ loc: `${SITIO}/tienda-de-patrones/${p.slug}`, lastmod: p.actualizado_en })),
    ...(catalogo.length ? [{ loc: `${SITIO}/catalogo`, lastmod: null as string | null }] : []),
    ...catalogo.map((p) => ({ loc: `${SITIO}/catalogo/${p.slug}`, lastmod: p.actualizado_en })),
    ...(blog.length ? [{ loc: `${SITIO}/blog`, lastmod: null as string | null }] : []),
    ...blog.map((a) => ({ loc: `${SITIO}/blog/${a.slug}`, lastmod: a.actualizado_en })),
  ]

  const cuerpo = urls
    .map((u) => {
      const lastmod = u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''
      return `  <url><loc>${u.loc}</loc>${lastmod}</url>`
    })
    .join('\n')

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${cuerpo}
</urlset>`
})
