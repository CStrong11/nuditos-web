import { supabaseAdmin } from '../../utils/admin'
import { compraParaOpinar } from '../../utils/opiniones'

// «Cancelar suscripción» de Gmail y otros (List-Unsubscribe de un clic): mandan
// un POST a esta dirección. Hace lo mismo que el botón de /opinar?baja=1.
export default defineEventHandler(async (event) => {
  const db = supabaseAdmin()
  const { email } = await compraParaOpinar(db, getQuery(event).token)
  const { error } = await db.from('compras_patron').update({ sin_opiniones: true }).eq('email', email)
  if (error) throw error
  return { ok: true }
})
