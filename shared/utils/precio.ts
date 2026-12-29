// Cálculo del precio de un tejido. Lo usa la calculadora pública.
export interface DatosPrecio {
  hilos: { precio: number, gramos: number, usados: number }[]
  otros: number
  horas: number
  valorHora: number
  indirectos: number // % sobre materiales + mano de obra
  ganancia: number // % sobre el costo
  comision: number // % que se queda la plataforma o el medio de pago
}

export function calcularPrecio(d: DatosPrecio) {
  const hilo = d.hilos.reduce((s, h) => s + (h.gramos > 0 ? (h.precio / h.gramos) * h.usados : 0), 0)
  const materiales = hilo + d.otros
  const manoObra = d.horas * d.valorHora
  const indirectos = (materiales + manoObra) * (d.indirectos / 100)
  const costo = materiales + manoObra + indirectos
  const ganancia = costo * (d.ganancia / 100)
  // La comisión se descuenta del precio final, por eso se divide y no se suma.
  const comisionPct = Math.min(Math.max(d.comision, 0), 90) / 100
  const precio = (costo + ganancia) / (1 - comisionPct)
  return { hilo, materiales, manoObra, indirectos, costo, ganancia, comision: precio * comisionPct, precio }
}

// Lee números como los escribe la gente: "12.000", "12,5", "1,200.50", "$ 8 000".
export function leerNumero(texto: string | number | null | undefined): number {
  let s = String(texto ?? '').replace(/[^\d.,]/g, '')
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '')
  else s = s.replace(',', '.')
  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : 0
}
