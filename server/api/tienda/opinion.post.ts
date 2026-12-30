import { supabaseAdmin } from '../../utils/admin'
import { compraParaOpinar } from '../../utils/opiniones'

// Opinión de quien recibió un patrón. Se entra con el token de su compra.
// Body: { token, accion: 'ver' | 'guardar' | 'baja', estrellas?, nombre?, comentario? }
const ENLACE = /https?:|www\.|\b[\w-]+\.(com|net|org|co|io|shop|info|ru|xyz)\b/i

export default defineEventHandler(async (event) => {
  const b = (await readBody<Record<string, unknown>>(event)) ?? {}
  const db = supabaseAdmin()
  const c = await compraParaOpinar(db, b.token)

  if (b.accion === 'ver') return { patron: c.patron, puede: c.puede, opinion: c.opinion }

  // No escribirle más para pedir opiniones, de ningún patrón.
  if (b.accion === 'baja') {
    const { error } = await db.from('compras_patron').update({ sin_opiniones: true }).eq('email', c.email)
    if (error) throw error
    return { ok: true }
  }

  if (b.accion !== 'guardar') throw createError({ statusCode: 400, statusMessage: 'Acción no válida' })
  if (!c.puede) throw createError({ statusCode: 403, statusMessage: 'Esta compra no puede dejar opinión' })

  const estrellas = b.estrellas
  const nombre = String(b.nombre ?? '').replace(/\s+/g, ' ').trim()
  const comentario = String(b.comentario ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim()
  // `data.campo` le dice a la página qué mensaje mostrar en su idioma.
  const falla = (campo: string) => createError({ statusCode: 400, statusMessage: 'Dato no valido', data: { campo } })
  if (typeof estrellas !== 'number' || !Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) throw falla('estrellas')
  if (nombre.length < 2 || nombre.length > 40 || nombre.includes('@')) throw falla('nombre')
  if (comentario.length > 600) throw falla('comentario')
  if (ENLACE.test(nombre) || ENLACE.test(comentario)) throw falla('enlace')

  const { error } = await db.from('opiniones_patron').upsert({
    compra_id: c.compraId,
    patron_id: c.patronId,
    nombre,
    estrellas,
    comentario: comentario || null,
  }, { onConflict: 'compra_id' })
  if (error) throw error
  return { ok: true }
})
