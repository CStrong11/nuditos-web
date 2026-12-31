import type { SupabaseClient } from '@supabase/supabase-js'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/// Maira y Cristian también descargan patrones para probarlos: sus opiniones no
/// cuentan (Google penaliza las que escribe el propio negocio).
export async function esDelEquipo(db: SupabaseClient, email: string): Promise<boolean> {
  const { data: userId, error } = await db.rpc('user_id_por_email', { p_email: email })
  if (error) throw error
  if (!userId) return false
  const { data: admin, error: e2 } = await db.rpc('es_admin', { p_user: userId })
  if (e2) throw e2
  return admin === true
}

/// Compra a la que pertenece el enlace, con su patrón y la opinión que ya dejó.
export async function compraParaOpinar(db: SupabaseClient, token: unknown) {
  if (typeof token !== 'string' || !UUID.test(token)) {
    throw createError({ statusCode: 404, statusMessage: 'Enlace no válido' })
  }
  const { data, error } = await db
    .from('compras_patron')
    .select('email, estado, patron_id, patron:patron_id(titulo, slug, thumbnail_path)')
    .eq('token', token).maybeSingle()
  if (error) throw error
  const compra = data as any
  if (!compra?.patron) throw createError({ statusCode: 404, statusMessage: 'Enlace no válido' })

  // Quien compra dos veces el mismo patrón opina una sola: vale su primera compra.
  const { data: primera, error: e2 } = await db
    .from('compras_patron').select('id')
    .eq('patron_id', compra.patron_id).eq('email', compra.email)
    .order('comprado_en', { ascending: true }).limit(1).single()
  if (e2) throw e2

  const { data: opinion, error: e3 } = await db
    .from('opiniones_patron').select('nombre, estrellas, comentario, actualizado_en')
    .eq('compra_id', primera.id).maybeSingle()
  if (e3) throw e3

  const { actualizado_en: guardadaEn = null, ...previa } = (opinion ?? {}) as any
  return {
    compraId: primera.id as string,
    patronId: compra.patron_id as string,
    email: compra.email as string,
    patron: compra.patron as { titulo: string; slug: string; thumbnail_path: string | null },
    puede: compra.estado === 'entregada' && !(await esDelEquipo(db, compra.email)),
    opinion: opinion ? previa as { nombre: string; estrellas: number; comentario: string | null } : null,
    guardadaEn: guardadaEn as string | null,
  }
}
