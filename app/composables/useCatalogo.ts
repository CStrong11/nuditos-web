import type { ProductoCatalogo } from '#shared/utils/pedido'

// Catálogo por encargo. Tabla `catalogo` (ver supabase/catalogo.sql).
export interface FilaCatalogo extends ProductoCatalogo {
  id: string
  descripcion: string | null
  categoria: string | null
  tamano: string | null
  tiempo_estimado: string | null
  fotos: string[]
  estado: 'borrador' | 'publicado' | 'archivado'
  destacado: boolean
}

const WHATSAPP_INICIAL = '573001809871'

// La tabla aún no existe (falta correr catalogo.sql): se trata como vacía.
export function faltaTabla(error: { code?: string } | null): boolean {
  return error?.code === 'PGRST205' || error?.code === '42P01'
}

// Número al que llegan los pedidos. Maira lo cambia desde el panel.
export function useWhatsappCatalogo() {
  const supabase = useSupabaseClient()
  return useAsyncData('catalogo-whatsapp', async () => {
    const { data } = await supabase.from('catalogo_ajustes').select('whatsapp').maybeSingle()
    return (data as { whatsapp: string } | null)?.whatsapp ?? WHATSAPP_INICIAL
  }, { default: () => WHATSAPP_INICIAL })
}
