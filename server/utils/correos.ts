// Envío de correos transaccionales con la API de Resend.
// (Independiente del SMTP de Supabase, que es solo para correos de auth.)

const REMITENTE = 'NuditosCol <hola@nuditoscol.com>'
const WEB = 'https://www.nuditoscol.com'
/// A dónde llegan los avisos internos (mensajes a los buzones y opiniones).
export const CORREO_AVISOS = 'cristianvabusiness@gmail.com'
const LOGO = `${WEB}/nuditos-logo.png`

/// Envía un correo HTML. Devuelve true si Resend lo aceptó.
export async function enviarCorreo(opts: {
  to: string
  subject: string
  html: string
  headers?: Record<string, string>
  idempotencia?: string // la misma clave en 24 h no envía dos veces
}): Promise<boolean> {
  const c = useRuntimeConfig()
  const apiKey = c.resendApiKey as string
  if (!apiKey) {
    console.error('Falta RESEND_API_KEY: no se envió el correo a', opts.to)
    return false
  }
  try {
    await $fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(opts.idempotencia ? { 'Idempotency-Key': opts.idempotencia } : {}),
      },
      body: { from: REMITENTE, reply_to: CORREO_SOPORTE, to: opts.to, subject: opts.subject, html: opts.html, headers: opts.headers },
    })
    return true
  } catch (e: any) {
    console.error('Resend falló:', e?.data ?? e?.message ?? e)
    return false
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/// Envoltura de marca, como las páginas: portada rosada con los personajes tras
/// la hebra, contenido en blanco y pie verde con el gatito. Las dos franjas son
/// PNG (public/correo) porque Gmail no muestra SVG; sin imágenes se lee igual.
/// `resumen` es la línea que se ve en la bandeja junto al asunto.
function plantilla(o: { titulo: string; resumen: string; cuerpo: string }): string {
  return `<!DOCTYPE html>
<html lang="es" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${o.titulo}</title></head>
<body style="margin:0;padding:0;background-color:#FBF6EE;font-family:Nunito,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div lang="es" dir="ltr">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${o.resumen}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF6EE;"><tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:500px;background-color:#ffffff;border-radius:28px;overflow:hidden;">
      <tr><td align="center" style="padding:30px 26px 6px;background-color:#F6D7E0;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="padding:7px 18px 7px 12px;background-color:#ffffff;border-radius:99px;"><a href="${WEB}" style="font-size:20px;font-weight:800;letter-spacing:-0.4px;color:#A94F6D;text-decoration:none;"><img src="${LOGO}" width="34" alt="" style="width:34px;height:auto;vertical-align:middle;border:0;">&nbsp;nuditoscol</a></td>
        </tr></table>
        <h1 style="margin:20px 0 0;font-family:'Baloo 2',Nunito,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:30px;line-height:1.12;font-weight:800;letter-spacing:-0.7px;color:#4A443D;">${o.titulo}</h1>
      </td></tr>
      <tr><td style="font-size:0;line-height:0;background-color:#F6D7E0;"><img src="${WEB}/correo/arriba.png" width="500" alt="" style="display:block;width:100%;height:auto;border:0;"></td></tr>
      <tr><td align="center" style="padding:14px 30px 4px;background-color:#ffffff;">
        ${o.cuerpo}
      </td></tr>
      <tr><td style="font-size:0;line-height:0;background-color:#ffffff;"><img src="${WEB}/correo/abajo.png" width="500" alt="" style="display:block;width:100%;height:auto;border:0;"></td></tr>
      <tr><td align="center" style="padding:12px 26px 26px;background-color:#4E7A4A;">
        <p style="margin:0;font-size:13px;line-height:1.7;color:#F4F9F2;">Hecho con hilo y cariño en Montería, Colombia<br>
          <a href="${WEB}/tienda-de-patrones" style="color:#ffffff;font-weight:700;">Más patrones</a> &nbsp;·&nbsp; <a href="https://www.instagram.com/nuditos.col_/" style="color:#ffffff;font-weight:700;">Instagram</a></p>
      </td></tr>
    </table>
  </td></tr></table>
  </div>
</body></html>`
}

const parrafo = (html: string) => `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#57494C;">${html}</p>`
const letraChica = (html: string) => `<p style="margin:0 0 10px;font-size:13px;line-height:1.55;color:#7D7368;">${html}</p>`

/// Foto del patrón con marco blanco, como en la página, y su nombre.
function tarjetaProducto(titulo: string, thumbnailUrl?: string | null): string {
  const img = thumbnailUrl
    ? `<img src="${thumbnailUrl}" width="150" height="150" alt="" style="display:block;margin:0 auto 12px;width:150px;height:150px;object-fit:cover;border-radius:20px;border:6px solid #ffffff;">`
    : ''
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 22px;"><tr>
      <td align="center" style="padding:18px 26px;background-color:#FBE9C9;border-radius:26px;">
        ${img}
        <div style="font-size:17px;line-height:1.25;font-weight:800;color:#4A443D;">${esc(titulo)}</div>
      </td>
    </tr></table>`
}

function boton(url: string, texto: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 20px;"><tr>
    <td style="border-radius:18px;background-color:#C06B86;border-bottom:4px solid #A05370;">
      <a href="${url}" style="display:inline-block;padding:15px 34px 13px;font-size:17px;font-weight:800;color:#ffffff;text-decoration:none;">${texto}</a>
    </td></tr></table>`
}

/// "2027-01-15" → "15 de enero"
const diaLanzamiento = (fecha: string) =>
  new Date(`${fecha.slice(0, 10)}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/// Correo de entrega: el patrón ya está disponible para descargar.
export function correoEntrega(opts: { titulo: string; descargaUrl: string; thumbnailUrl?: string | null }): { subject: string; html: string } {
  return {
    subject: `Tu patrón "${opts.titulo}" está listo`,
    html: plantilla({
      titulo: '¡Tu patrón está listo!',
      resumen: 'Descárgalo ahora: el enlace dura 7 días.',
      cuerpo: `${parrafo('Gracias por tejer con nosotros. Descarga tu PDF, busca tus hilos y a disfrutar. 🧶')}
        ${tarjetaProducto(opts.titulo, opts.thumbnailUrl)}
        ${boton(opts.descargaUrl, 'Descargar mi patrón')}
        ${letraChica('El enlace funciona por <strong>7 días</strong>. Guarda el PDF en un lugar seguro.')}
        ${letraChica(`¿No funciona el botón? Copia y pega este enlace:<br><a href="${opts.descargaUrl}" style="color:#A94F6D;word-break:break-all;">${opts.descargaUrl}</a>`)}`,
    }),
  }
}

/// Correo de preventa: reserva confirmada, se entrega el día del lanzamiento.
export function correoPreventa(opts: { titulo: string; fecha: string; thumbnailUrl?: string | null }): { subject: string; html: string } {
  const dia = diaLanzamiento(opts.fecha)
  return {
    subject: `Reservaste "${opts.titulo}": te llega el ${dia}`,
    html: plantilla({
      titulo: '¡Tu patrón está reservado!',
      resumen: `Te llega a este correo el ${dia}.`,
      cuerpo: `${parrafo('Gracias por reservarlo en preventa. Serás de las primeras personas en tejerlo. 💛')}
        ${tarjetaProducto(opts.titulo, opts.thumbnailUrl)}
        ${parrafo(`Te enviaremos el PDF a este mismo correo el <strong style="color:#A94F6D;">${dia}</strong>, el día de su lanzamiento. No tienes que hacer nada más.`)}`,
    }),
  }
}

/// Invitación a opinar, unos días después de recibir el patrón.
export function correoOpinion(opts: { titulo: string; opinarUrl: string; thumbnailUrl?: string | null }): { subject: string; html: string } {
  return {
    subject: `¿Qué tal te pareció "${opts.titulo}"?`,
    html: plantilla({
      titulo: '¿Cómo te fue con tu patrón?',
      resumen: 'Cuéntanos en menos de un minuto, sin crear cuenta.',
      cuerpo: `${parrafo('Hace unos días descargaste este patrón. ¿Nos cuentas qué te pareció? Tu opinión, buena o mala, ayuda a otras tejedoras a decidirse y a nosotros a mejorar.')}
        ${tarjetaProducto(opts.titulo, opts.thumbnailUrl)}
        ${boton(opts.opinarUrl, 'Dejar mi opinión')}
        ${letraChica('Toma menos de un minuto y no necesitas cuenta.')}
        ${letraChica(`Solo te preguntamos una vez por cada patrón. <a href="${opts.opinarUrl}?baja=1" style="color:#7D7368;">No quiero recibir más correos como este</a>`)}`,
    }),
  }
}

/// Aviso interno: entró un mensaje a un buzón de Resend. Remitente y asunto los
/// escribe quien manda el correo, así que siempre van escapados.
export function correoAvisoBuzon(opts: { buzon: string; de: string; asunto: string; adjuntos: number }): { subject: string; html: string } {
  const asunto = recortarLinea(opts.asunto, 120) || '(sin asunto)'
  const de = recortarLinea(opts.de, 120)
  return {
    subject: `📩 ${opts.buzon.split('@')[0]}: ${asunto}`,
    html: plantilla({
      titulo: 'Tienes un mensaje nuevo',
      resumen: esc(`De ${de}`),
      cuerpo: `${parrafo(`Llegó a <strong>${esc(opts.buzon)}</strong>.`)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;"><tr>
          <td style="padding:18px 22px;background-color:#FBE9C9;border-radius:22px;font-size:15px;line-height:1.6;color:#4A443D;word-break:break-word;">
            <strong>De:</strong> ${esc(de)}<br><strong>Asunto:</strong> ${esc(asunto)}${opts.adjuntos ? `<br><strong>Adjuntos:</strong> ${opts.adjuntos}` : ''}
          </td>
        </tr></table>
        ${boton('https://resend.com/inboxes', 'Leer y responder')}
        ${letraChica('Responde desde Resend, no desde este aviso: así a la persona le llega desde tu correo de NuditosCol.')}`,
    }),
  }
}

/// Aviso interno: alguien opinó sobre un patrón, o cambió lo que había opinado.
/// Nombre y comentario los escribe esa persona: siempre van escapados.
export function correoAvisoOpinion(opts: { titulo: string; slug: string; nombre: string; estrellas: number; comentario: string | null; cambio: boolean }): { subject: string; html: string } {
  const titulo = recortarLinea(opts.titulo, 80)
  const enlace = `${WEB}/tienda-de-patrones/${encodeURIComponent(opts.slug)}#opiniones`
  return {
    subject: `${opts.cambio ? 'Cambiaron una opinión' : 'Nueva opinión'}: ${opts.estrellas} de 5 en "${titulo}"`,
    html: plantilla({
      titulo: opts.cambio ? 'Cambiaron una opinión' : 'Tienes una opinión nueva',
      resumen: esc(`${opts.nombre}: ${recortarLinea(opts.comentario ?? 'sin comentario', 120)}`),
      cuerpo: `${parrafo(`Sobre el patrón <strong>${esc(titulo)}</strong>. ${opts.cambio ? 'Así quedó ahora:' : 'Ya está publicada.'}`)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;"><tr>
          <td style="padding:20px 22px;background-color:#FBE9C9;border-radius:22px;font-size:16px;line-height:1.6;color:#4A443D;word-break:break-word;">
            <span role="img" aria-label="${opts.estrellas} de 5 estrellas" style="font-size:24px;line-height:1.2;letter-spacing:2px;color:#C47F12;">${'★'.repeat(opts.estrellas)}<span style="color:#DCC79F;">${'★'.repeat(5 - opts.estrellas)}</span></span><br>
            ${opts.comentario ? esc(opts.comentario).replace(/\n/g, '<br>') : '<em>Solo dejó las estrellas, sin comentario.</em>'}<br>
            <strong>${esc(opts.nombre)}</strong>
          </td>
        </tr></table>
        ${boton(enlace, 'Verla en la página')}
        ${letraChica('Si es spam, tiene insultos o muestra datos personales, puedes ocultarla en <a href="https://admin.nuditoscol.com/panel/opiniones" style="color:#A94F6D;">el panel de opiniones</a>.')}`,
    }),
  }
}

const recortarLinea = (s: string, max: number) => {
  const l = [...s.replace(/\s+/g, ' ').trim()]
  return l.length > max ? `${l.slice(0, max - 1).join('')}…` : l.join('')
}
