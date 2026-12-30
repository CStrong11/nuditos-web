import { supabaseAdmin } from '../../utils/admin'
import { correoOpinion, enviarCorreo } from '../../utils/correos'
import { esDelEquipo } from '../../utils/opiniones'
import { thumbnailUrl } from '../../utils/patrones'

// Cron diario (Vercel): a los 7 días de recibir un patrón, invita a opinar.
// Una sola vez por patrón y máximo un correo por semana a cada persona.
const DIAS_ESPERA = 7
const DIAS_MAXIMO = 60
const DIAS_ENTRE_CORREOS = 7
const TOPE_DIARIO = 25 // Resend gratis da 100 al día y también entrega los PDF

const haceDias = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString()

export default defineEventHandler(async (event) => {
  const c = useRuntimeConfig()
  const secret = c.cronSecret as string
  if (secret && getHeader(event, 'authorization') !== `Bearer ${secret}`) {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const db = supabaseAdmin()
  const { data: compras, error } = await db
    .from('compras_patron')
    .select('id, email, token, patron_id, patron:patron_id(titulo, estado, thumbnail_path)')
    .eq('estado', 'entregada')
    .eq('sin_opiniones', false)
    .is('opinion_pedida_en', null)
    .gt('descargas', 0)
    .gte('entregado_en', haceDias(DIAS_MAXIMO))
    .lte('entregado_en', haceDias(DIAS_ESPERA))
    .order('entregado_en', { ascending: true })
    .limit(300)
  if (error) throw createError({ statusCode: 500, statusMessage: error.message })

  // Quien pidió no recibir más (aunque haya sido con otra compra) y quien ya
  // recibió uno esta semana por otro patrón.
  const correos = [...new Set((compras ?? []).map(x => x.email))]
  const { data: bajas, error: e2 } = correos.length
    ? await db.from('compras_patron').select('email').in('email', correos)
        .or(`sin_opiniones.eq.true,opinion_pedida_en.gte.${haceDias(DIAS_ENTRE_CORREOS)}`)
    : { data: [], error: null }
  if (e2) throw createError({ statusCode: 500, statusMessage: e2.message })
  const saltar = new Set((bajas ?? []).map(x => x.email))

  let enviados = 0, fallidos = 0
  for (const compra of (compras ?? []) as any[]) {
    if (enviados + fallidos >= TOPE_DIARIO) break
    if (saltar.has(compra.email) || compra.patron?.estado !== 'publicado') continue
    saltar.add(compra.email)
    if (await esDelEquipo(db, compra.email)) continue

    // Se marca ANTES de enviar: si algo se cae, mejor un correo menos que uno repetido.
    const marcar = (cuando: string | null) => db.from('compras_patron')
      .update({ opinion_pedida_en: cuando }).eq('patron_id', compra.patron_id).eq('email', compra.email)
    const { error: e3 } = await marcar(new Date().toISOString())
    if (e3) { console.error('No se pudo marcar la compra', compra.id, e3); fallidos += 1; continue }

    const { subject, html } = correoOpinion({
      titulo: compra.patron.titulo,
      opinarUrl: `${c.public.sitioUrl}/opinar/${compra.token}`,
      thumbnailUrl: thumbnailUrl(db, compra.patron.thumbnail_path),
    })
    // El «cancelar suscripción» que Gmail pone junto al remitente.
    const headers = {
      'List-Unsubscribe': `<${c.public.sitioUrl}/api/tienda/baja-opiniones?token=${compra.token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    }
    if (await enviarCorreo({ to: compra.email, subject, html, headers })) enviados += 1
    else { await marcar(null); fallidos += 1 }
  }

  return { ok: true, revisadas: compras?.length ?? 0, enviados, fallidos }
})
