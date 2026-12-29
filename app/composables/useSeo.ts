// Etiquetas SEO de una página pública: título, descripción, canonical, Open
// Graph, Twitter y datos estructurados. `datos` es una función para que siga
// siendo reactivo (idioma, patrón cargado…): llamarla después de declararlos.
export const SITIO = 'https://www.nuditoscol.com'
export const MARCA = 'NuditosCol'

// Perfiles oficiales de la marca. Google los usa para reconocer que son la
// misma NuditosCol; al agregar uno aquí sale en los datos de todo el sitio.
export const INSTAGRAM = 'https://www.instagram.com/nuditos.col_/'
export const REDES = [INSTAGRAM]

export const ORGANIZACION = {
  '@type': 'Organization',
  '@id': `${SITIO}/#org`,
  name: MARCA,
  alternateName: 'Nuditos Col',
  url: SITIO,
  logo: `${SITIO}/nuditos-logo.png`,
  description: 'App para tejedoras que venden, tienda de patrones de amigurumi en PDF y amigurumis tejidos a mano por encargo, desde Colombia.',
  address: { '@type': 'PostalAddress', addressLocality: 'Montería', addressRegion: 'Córdoba', addressCountry: 'CO' },
  sameAs: REDES,
}

interface DatosSeo {
  titulo: string
  descripcion?: string
  ruta: string
  imagen?: string // ruta local o URL absoluta
  tipo?: 'website' | 'article' | 'product'
  indexar?: boolean
  lang?: string
  jsonLd?: object | object[]
}

export function useSeo(datos: () => DatosSeo) {
  useHead(() => {
    const d = datos()
    const url = SITIO + d.ruta
    const img = d.imagen?.startsWith('http') ? d.imagen : SITIO + (d.imagen ?? '/og/nuditos.jpg')
    const desc = d.descripcion ? recortar(d.descripcion, 160) : undefined
    if (d.indexar === false) return { title: d.titulo, meta: [{ name: 'robots', content: 'noindex, follow' }] }
    return {
      ...(d.lang ? { htmlAttrs: { lang: d.lang } } : {}),
      title: d.titulo,
      link: [{ rel: 'canonical', href: url }],
      meta: [
        ...(desc ? [{ name: 'description', content: desc }, { property: 'og:description', content: desc }] : []),
        { name: 'robots', content: 'index, follow, max-image-preview:large' },
        { property: 'og:type', content: d.tipo ?? 'website' },
        { property: 'og:site_name', content: MARCA },
        { property: 'og:title', content: d.titulo },
        { property: 'og:url', content: url },
        { property: 'og:image', content: img },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      // Se escapa "<" porque puede llevar texto escrito desde el panel.
      script: d.jsonLd ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(d.jsonLd).replace(/</g, '\\u003c') }] : [],
    }
  })
}

export function recortar(texto: string, max: number): string {
  const s = texto.replace(/\s+/g, ' ').trim()
  return s.length <= max ? s : s.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, '') + '…'
}

export function migas(items: [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, ruta], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITIO + ruta })),
  }
}
