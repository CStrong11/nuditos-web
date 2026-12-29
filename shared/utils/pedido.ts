// Pedidos del catálogo: precios en pesos colombianos, reparto 50/50 y el
// mensaje de WhatsApp. Lo usan la página pública y el panel.
export interface ProductoCatalogo {
  slug: string
  titulo: string
  precio: number | null // COP; null = a cotizar
  precio_desde?: boolean
}

export interface DatosPedido {
  producto: ProductoCatalogo | null // null = pedido personalizado
  cantidad: number
  detalles?: string
  fecha?: string // AAAA-MM-DD
  ciudad?: string
  nombre?: string
}

export function pesos(v: number): string {
  return '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function precioCatalogo(p: { precio: number | null, precio_desde?: boolean }): string {
  if (p.precio == null) return 'A cotizar'
  return (p.precio_desde ? 'Desde ' : '') + pesos(Number(p.precio))
}

// Mitad para iniciar y mitad al entregar; si es impar, el peso sobrante va al final.
export function repartirPago(precio: number, cantidad: number) {
  const total = Math.round(precio) * cantidad
  const inicio = Math.floor(total / 2)
  return { total, inicio, entrega: total - inicio }
}

export function mensajePedido(d: DatosPedido, sitio: string): string {
  const p = d.producto
  const linea = (nombre: string, valor?: string) => valor?.trim() ? `${nombre}: ${valor.trim()}` : null
  const pago = p?.precio != null ? repartirPago(Number(p.precio), d.cantidad) : null
  const desde = p?.precio_desde ? 'desde ' : ''
  const fecha = d.fecha ? d.fecha.split('-').reverse().join('/') : ''
  return [
    '¡Hola! 🧶 Vengo del catálogo de NuditosCol y quiero hacer este pedido:',
    '',
    `*${p ? p.titulo.trim() : 'Pedido personalizado'}*`,
    `Cantidad: ${d.cantidad}`,
    pago ? `Precio: ${desde}${pesos(Number(p!.precio))}${d.cantidad > 1 ? ` c/u · total ${desde}${pesos(pago.total)}` : ''}` : 'Precio: por cotizar',
    linea(p ? 'Detalles' : 'Lo que quiero', d.detalles),
    linea('Lo necesito para', fecha),
    linea('Ciudad de entrega', d.ciudad),
    linea('Mi nombre', d.nombre),
    '',
    pago
      ? `Entiendo que se paga el 50% para iniciar (${desde}${pesos(pago.inicio)}) y el 50% al momento de la entrega (${desde}${pesos(pago.entrega)}).`
      : 'Entiendo que se paga el 50% para iniciar y el 50% al momento de la entrega.',
    '¿Me confirmas el precio final y el tiempo de entrega?',
    ...(p ? ['', `${sitio}/catalogo/${p.slug}`] : []),
  ].filter(l => l !== null).join('\n')
}

export function enlaceWhatsapp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}

// Acepta "300 123 4567" o "+57 300 123 4567". null si no parece un número válido.
export function normalizarWhatsapp(texto: string): string | null {
  let n = texto.replace(/\D/g, '').replace(/^00/, '')
  if (/^3\d{9}$/.test(n)) n = `57${n}`
  return /^\d{10,15}$/.test(n) ? n : null
}
