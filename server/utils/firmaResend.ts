import { createHmac, timingSafeEqual } from 'node:crypto'

const TOLERANCIA_SEG = 5 * 60

/// Verifica la firma de un webhook de Resend (formato Svix): HMAC-SHA256 en
/// base64 de "id.fecha.cuerpo". La cabecera puede traer varias, separadas por
/// espacios ("v1,xxx v1,yyy"), mientras se cambia de secreto.
export function firmaResendValida(
  cuerpo: string,
  cab: { id?: string; fecha?: string; firmas?: string },
  secreto: string,
  ahora = Date.now(),
): boolean {
  if (!cab.id || !cab.fecha || !cab.firmas || !secreto) return false
  if (!/^\d+$/.test(cab.fecha) || Math.abs(ahora / 1000 - Number(cab.fecha)) > TOLERANCIA_SEG) return false
  const clave = Buffer.from(secreto.trim().replace(/^whsec_/, ''), 'base64')
  if (!clave.length) return false
  const esperada = createHmac('sha256', clave).update(`${cab.id}.${cab.fecha}.${cuerpo}`).digest()
  return cab.firmas.split(' ').some((f) => {
    const [version, firma] = f.split(',')
    if (version !== 'v1' || !firma) return false
    const b = Buffer.from(firma, 'base64')
    return b.length === esperada.length && timingSafeEqual(b, esperada)
  })
}
