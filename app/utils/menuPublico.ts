import type { Idioma } from '~/composables/useTiendaI18n'

// Opciones del sitio público. Las leen el navbar y el pie, así siempre muestran
// lo mismo en todas las páginas e idiomas. Para agregar una página, se agrega
// a un grupo (con su frase en los cuatro idiomas).
// `seccion`: ancla de la landing. `soloEs`: página que solo existe en español.
export interface EnlaceMenu { texto: string, frase: string, icono: string, a: string, seccion?: boolean, soloEs?: boolean }
export interface GrupoMenu { id: string, texto: string, enlaces: EnlaceMenu[] }

type Par = [texto: string, frase: string]
const TEXTOS: Record<Idioma, { app: string, recursos: string, funciones: Par, instalar: Par, precios: Par, patrones: Par, catalogo: Par, calculadora: Par, guias: Par, blog: Par }> = {
  es: {
    app: 'La app', recursos: 'Recursos',
    funciones: ['Funciones', 'Hilos, insumos y costos'], instalar: ['Instalar', 'En tu teléfono, sin tienda'], precios: ['Precios', '14 días gratis, sin tarjeta'],
    patrones: ['Patrones', 'Amigurumis en PDF'], catalogo: ['Catálogo', 'Tejidos a mano por encargo'],
    calculadora: ['Calculadora', 'Cuánto cobrar por tu tejido'], guias: ['Guías', 'Para vender lo que tejes'], blog: ['Blog', 'Ideas y consejos de crochet'],
  },
  en: {
    app: 'The app', recursos: 'Resources',
    funciones: ['Features', 'Yarn, supplies and costs'], instalar: ['Install', 'On your phone, no app store'], precios: ['Pricing', '14 days free, no card'],
    patrones: ['Patterns', 'Amigurumi PDFs'], catalogo: ['Catalog', 'Handmade to order'],
    calculadora: ['Calculator', 'What to charge for your work'], guias: ['Guides', 'For selling what you make'], blog: ['Blog', 'Crochet ideas and tips'],
  },
  pt: {
    app: 'O app', recursos: 'Conteúdos',
    funciones: ['Recursos', 'Fios, insumos e custos'], instalar: ['Instalar', 'No celular, sem loja'], precios: ['Preços', '14 dias grátis, sem cartão'],
    patrones: ['Padrões', 'Amigurumis em PDF'], catalogo: ['Catálogo', 'Feitos à mão sob encomenda'],
    calculadora: ['Calculadora', 'Quanto cobrar pela sua peça'], guias: ['Guias', 'Para vender o que você faz'], blog: ['Blog', 'Ideias e dicas de crochê'],
  },
  fr: {
    app: 'L’appli', recursos: 'Ressources',
    funciones: ['Fonctionnalités', 'Fils, fournitures et coûts'], instalar: ['Installer', 'Sur votre téléphone, sans store'], precios: ['Tarifs', '14 jours gratuits, sans carte'],
    patrones: ['Patrons', 'Amigurumis en PDF'], catalogo: ['Catalogue', 'Faits main sur commande'],
    calculadora: ['Calculatrice', 'Combien facturer votre ouvrage'], guias: ['Guides', 'Pour vendre vos créations'], blog: ['Blog', 'Idées et conseils de crochet'],
  },
}

export const inicioPublico = (idioma: Idioma) => idioma === 'es' ? '/' : `/${idioma}`

export function menuPublico(idioma: Idioma): GrupoMenu[] {
  const t = TEXTOS[idioma]
  const inicio = inicioPublico(idioma)
  const e = ([texto, frase]: Par, icono: string, a: string, extra: Partial<EnlaceMenu> = {}): EnlaceMenu => ({ texto, frase, icono, a, ...extra })
  return [
    { id: 'app', texto: t.app, enlaces: [
      e(t.funciones, '🧶', `${inicio}#funciones`, { seccion: true }),
      e(t.instalar, '📲', `${inicio}#instalar`, { seccion: true }),
      e(t.precios, '💗', `${inicio}#precios`, { seccion: true }),
    ] },
    { id: 'patrones', texto: t.patrones[0], enlaces: [e(t.patrones, '📄', '/tienda-de-patrones')] },
    { id: 'catalogo', texto: t.catalogo[0], enlaces: [e(t.catalogo, '🧸', '/catalogo', { soloEs: true })] },
    { id: 'recursos', texto: t.recursos, enlaces: [
      e(t.calculadora, '🧮', '/calculadora-precio-amigurumi', { soloEs: true }),
      e(t.guias, '📖', '/guias', { soloEs: true }),
      e(t.blog, '📝', '/blog', { soloEs: true }),
    ] },
  ]
}
