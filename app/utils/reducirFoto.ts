// Achica una foto antes de subirla (las del celular pesan varios MB). Siempre
// JPEG: también se usa en los correos, donde WebP no se ve en todos lados.
const LADO_MAX = 1600

export async function reducirFoto(archivo: File): Promise<File> {
  try {
    const img = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
    const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(img.width * escala)
    lienzo.height = Math.round(img.height * escala)
    const ctx = lienzo.getContext('2d')!
    ctx.fillStyle = '#fff' // los PNG transparentes quedarían negros
    ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
    img.close()
    const blob = await new Promise<Blob | null>(r => lienzo.toBlob(r, 'image/jpeg', 0.82))
    // Si ya venía liviana y sin achicar, se queda la original.
    if (!blob || (escala === 1 && blob.size >= archivo.size)) return archivo
    return new File([blob], archivo.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return archivo // formato que el navegador no abre: se sube tal cual
  }
}

export function extension(archivo: File): string {
  return (archivo.name.split('.').pop() || 'jpg').toLowerCase()
}
