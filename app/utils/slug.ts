export function slugify(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita acentos
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
}

/// Devuelve un slug libre en la tabla probando base, base-2, base-3…
export async function slugUnico(supabase: any, tabla: string, base: string): Promise<string> {
  for (let i = 1; i <= 50; i++) {
    const intento = i === 1 ? base : `${base}-${i}`
    const { data } = await supabase.from(tabla).select('id').eq('slug', intento).maybeSingle()
    if (!data) return intento
  }
  return `${base}-${Date.now()}`
}
