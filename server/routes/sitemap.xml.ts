import { supabaseAdmin } from '../utils/admin'

// Sitemap dinámico: páginas fijas de la landing/legal + los patrones
// publicados de la tienda (para que Google los indexe a medida que salen).
const SITIO = 'https://www.nuditoscol.com'
const ESTATICAS = ['/', '/tienda-de-patrones', '/terminos', '/privacidad', '/reembolsos', '/ayuda']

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

  const urls = [
    ...ESTATICAS.map((p) => ({ loc: SITIO + p, lastmod: null as string | null })),
    ...patrones.map((p) => ({ loc: `${SITIO}/tienda-de-patrones/${p.slug}`, lastmod: p.actualizado_en })),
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
