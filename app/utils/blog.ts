// Blog: tabla `blog` (ver supabase/blog.sql). El texto se guarda en Markdown.
export interface FilaBlog {
  id: string
  slug: string
  titulo: string
  titulo_seo: string | null
  descripcion: string | null
  contenido: string
  portada: string | null
  portada_alt: string | null
  estado: 'borrador' | 'publicado'
  publicado_en: string | null
  creado_en: string
  actualizado_en: string
}

// La IA marca dónde va cada foto con [FOTO: descripción]. En el panel se cambia
// por una foto real; con marcas pendientes no se puede publicar.
export const MARCA_FOTO = /\[FOTO:\s*([^\]]*)\]/gi
export const ALT_PENDIENTE = 'describe la foto aquí'

export function fotosPendientes(contenido: string) {
  return [...contenido.matchAll(MARCA_FOTO)].map(m => ({ marca: m[0], texto: m[1]!.trim() }))
}

export const minutosLectura = (texto: string) => Math.max(1, Math.round(texto.split(/\s+/).length / 200))

export const fechaLarga = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })

// Markdown → HTML. El HTML escrito a mano y los enlaces peligrosos salen como
// texto. La librería se carga solo cuando hace falta (en el servidor o el panel).
export async function htmlArticulo(contenido: string, fotosVercel: boolean, borrador = false): Promise<string> {
  const { default: MarkdownIt } = await import('markdown-it')
  const md = new MarkdownIt({ html: false, linkify: true })
  const { escapeHtml } = md.utils

  // El título de la página ya es el h1.
  md.core.ruler.push('sin_h1', (estado) => {
    for (const t of estado.tokens) if (t.type.startsWith('heading_') && t.tag === 'h1') t.tag = 'h2'
  })
  md.renderer.rules.image = (tokens, i) => {
    const src = tokens[i]!.attrGet('src') ?? ''
    const alt = escapeHtml(tokens[i]!.content)
    const propia = fotosVercel && src.includes('/storage/v1/object/public/blog/')
    const version = (w: number) => `/_vercel/image?url=${encodeURIComponent(src)}&w=${w}&q=75`
    // Igual que FotoLiviana: si la versión liviana falla, muestra la original.
    return propia
      ? `<img src="${version(640)}" srcset="${FOTO_ANCHOS.map(w => `${version(w)} ${w}w`).join(', ')}" sizes="(min-width: 760px) 676px, 92vw" data-original="${escapeHtml(src)}" onerror="this.onerror=null;this.removeAttribute('srcset');this.src=this.dataset.original" alt="${alt}" loading="lazy" decoding="async">`
      : `<img src="${escapeHtml(src)}" alt="${alt}" loading="lazy" decoding="async">`
  }
  return md.render(contenido.replace(MARCA_FOTO, (_, texto) => borrador ? `\n\n> 📷 Falta una foto: ${texto}\n\n` : ''))
}

// Instrucciones para pedirle un borrador a cualquier IA (ChatGPT, Claude…).
// El formato de respuesta es el que entiende leerBorrador().
export function instruccionesIA(tema: string, publicados: string[]): string {
  const existentes = [...GUIAS.map(g => g.titulo), ...publicados]
  return `Escribe un artículo para el blog de NuditosCol (www.nuditoscol.com), una marca colombiana con una app para tejedoras que venden crochet, patrones de amigurumi en PDF y amigurumis tejidos a mano por encargo.

TEMA: ${tema.trim() || '(escribe aquí el tema)'}

CÓMO ESCRIBIRLO
- En español de Colombia, tuteando, con frases cortas y tono cálido y directo. Sin relleno ni frases de cajón.
- Responde la pregunta principal en el primer párrafo y desarrolla después.
- Entre 700 y 1.100 palabras, con subtítulos (##) que digan algo concreto, como los buscaría la gente en Google.
- Da pasos, medidas y ejemplos útiles. Si un número es solo un ejemplo, dilo.
- Escribe para quien teje en Colombia: menciona hilos, materiales y palabras que se usen y se consigan aquí. Si no estás seguro de que una marca se venda en Colombia, no la nombres. Maira, la tejedora de la marca, normalmente usa Silvigurumi (100 % acrílico con apariencia de algodón).
- NO inventes testimonios, estadísticas, precios de NuditosCol, experiencias personales ni funciones de la app. Si falta un dato real, escribe [CONFIRMAR: qué dato].
- Incluye de 1 a 3 enlaces, solo donde ayuden, y solo a estas páginas:
  - [calculadora de precio](/calculadora-precio-amigurumi)
  - [patrones de amigurumi](/tienda-de-patrones)
  - [catálogo por encargo](/catalogo)
${GUIAS.map(g => `  - [${g.titulo}](/guias/${g.slug})`).join('\n')}
- Marca de 2 a 4 lugares para fotos, cada uno en su propia línea, así: [FOTO: descripción corta de lo que se ve]
- No repitas estos artículos que ya existen:
${existentes.map(t => `  - ${t}`).join('\n')}

RESPONDE SOLO CON ESTE FORMATO, sin nada antes ni después:
TÍTULO: (claro y natural, máximo 70 caracteres)
TÍTULO SEO: (con las palabras que la gente busca, máximo 47 caracteres, sin el nombre de la marca)
DESCRIPCIÓN: (qué va a aprender quien lo lea, entre 110 y 155 caracteres)
---
(el artículo en Markdown, sin repetir el título)`
}

export interface Borrador { titulo: string, titulo_seo: string, descripcion: string, contenido: string }

// Lee la respuesta de la IA. Tolera saludos antes, negritas y bloques de código.
export function leerBorrador(texto: string): Borrador {
  const lineas = texto.replace(/\r\n?/g, '\n').trim().split('\n')
  const b: Borrador = { titulo: '', titulo_seo: '', descripcion: '', contenido: '' }
  const campo = /^[\s*_#>]*(t[ií]tulo seo|t[ií]tulo|descripci[oó]n)[\s*_]*:[\s*_]*(.*?)[\s*_]*$/i
  let i = lineas.slice(0, 15).findIndex(l => campo.test(l))
  if (i >= 0) {
    for (; i < lineas.length; i++) {
      const m = lineas[i]!.match(campo)
      if (m) {
        const clave = m[1]!.toLowerCase()
        b[clave.startsWith('d') ? 'descripcion' : clave.endsWith('seo') ? 'titulo_seo' : 'titulo'] = m[2]!
      } else if (lineas[i]!.trim()) break
    }
  } else i = 0
  let resto = lineas.slice(i).join('\n').trim().replace(/^```\w*\n/, '').replace(/^-{3,}\n/, '').trim()
  // Un ``` suelto al final es el cierre del bloque que envolvía la respuesta.
  if ((resto.match(/^```/gm) ?? []).length % 2) resto = resto.replace(/\n```\s*$/, '')
  const h1 = resto.match(/^# +(.+)\n?/)
  if (h1 && (!b.titulo || b.titulo === h1[1]!.trim())) {
    b.titulo = h1[1]!.trim()
    resto = resto.slice(h1[0].length)
  }
  b.contenido = resto.trim()
  return b
}
