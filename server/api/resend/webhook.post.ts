import { correoAvisoBuzon, enviarCorreo } from '../../utils/correos'
import { firmaResendValida } from '../../utils/firmaResend'

// Resend llama aquí cuando entra un mensaje a soporte@ o hola@ (evento
// «inbox.email.received») y le avisamos a Cristian en su Gmail.
const AVISAR_A = 'cristianvabusiness@gmail.com'
// Informes DMARC diarios de Google y otros: llegan a hola@ y no los lee nadie.
const INFORME_DMARC = /^\s*(\[[^\]]*\]\s*)?report domain:/i

export default defineEventHandler(async (event) => {
  const secreto = useRuntimeConfig().resendWebhookSecret as string
  if (!secreto) throw createError({ statusCode: 503, statusMessage: 'Falta RESEND_WEBHOOK_SECRET' })

  const cuerpo = (await readRawBody(event, 'utf8')) || ''
  const id = getHeader(event, 'svix-id')
  const valida = firmaResendValida(cuerpo, {
    id,
    fecha: getHeader(event, 'svix-timestamp'),
    firmas: getHeader(event, 'svix-signature'),
  }, secreto)
  if (!valida) throw createError({ statusCode: 401, statusMessage: 'Firma no valida' })

  const { type, data } = JSON.parse(cuerpo)
  const correo = data?.email
  if (type !== 'inbox.email.received' || correo?.direction !== 'inbound') return { ok: true, nota: 'evento ignorado' }
  if (['spam', 'trash'].includes(data.thread?.folder)) return { ok: true, nota: 'spam' }
  const asunto = String(correo.subject ?? '')
  if (INFORME_DMARC.test(asunto)) return { ok: true, nota: 'informe dmarc' }

  // En copia o copia oculta la dirección nuestra puede no venir en «to».
  const buzon = [...(correo.to ?? []), ...(correo.cc ?? [])]
    .map((d: string) => d.match(/[\w.+-]+@nuditoscol\.com/i)?.[0]?.toLowerCase()).find(Boolean) ?? CORREO_SOPORTE

  const { subject, html } = correoAvisoBuzon({
    buzon,
    de: String(correo.from ?? ''),
    asunto,
    adjuntos: correo.attachments?.length ?? 0,
  })
  // Si no sale, se responde con error y Resend lo reintenta; la clave evita que
  // un reintento mande el aviso dos veces.
  if (!await enviarCorreo({ to: AVISAR_A, subject, html, idempotencia: `aviso-${id}` })) {
    throw createError({ statusCode: 502, statusMessage: 'No se pudo enviar el aviso' })
  }
  return { ok: true }
})
