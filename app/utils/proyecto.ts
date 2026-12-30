// Cuentas de un proyecto: lo que cuesta hacerlo y en cuánto venderlo.
// Las usan Inicio, la lista de proyectos y el detalle, para que digan lo mismo.

export interface CostoProyecto {
  hilos: number
  insumos: number
  tiempo: number
  total: number
  /// Materiales usados a los que les falta el precio: no entran en la cuenta.
  sinPrecio: { nombre: string, ruta: string }[]
}

export function costoProyecto(gastos: GastoMovimiento[], gastosInsumo: GastoInsumo[], minutos: number, valorHora: number): CostoProyecto {
  const faltan = new Map<string, { nombre: string, ruta: string }>()
  let hilos = 0, insumos = 0
  for (const m of gastos) {
    const c = costoEstimado(m)
    if (c == null) faltan.set(m.hilo_id, { nombre: m.hilo?.nombre ?? 'Hilo', ruta: `/hilos/${m.hilo_id}/editar` })
    else hilos += c
  }
  for (const m of gastosInsumo) {
    const c = costoEstimadoInsumo(m)
    if (c == null) faltan.set(m.insumo_id, { nombre: m.insumo?.nombre ?? 'Insumo', ruta: `/insumos/${m.insumo_id}/editar` })
    else insumos += c
  }
  const tiempo = minutos / 60 * (valorHora || 0)
  return { hilos, insumos, tiempo, total: hilos + insumos + tiempo, sinPrecio: [...faltan.values()] }
}

export const GANANCIA_BASE = 30

/// El % del proyecto manda; si no tiene, el general de la persona; si no, el de la app.
export function gananciaDe(proyecto?: { ganancia?: number | null } | null, perfil?: { ganancia?: number | null } | null): number {
  return Number(proyecto?.ganancia ?? perfil?.ganancia ?? GANANCIA_BASE)
}
/// En montos grandes sube a la centena: nadie cobra $70.434.
export function precioSugerido(costo: number, ganancia: number): number {
  const p = costo * (1 + ganancia / 100)
  return p >= 10000 ? Math.ceil(Number((p / 100).toFixed(4))) * 100 : p
}

/// Plata para leer de un vistazo: sin centavos en montos grandes.
export function dineroRedondo(v: number): string {
  return dinero(Math.abs(v) >= 1000 ? Math.round(v) : v)
}

/// «32 g», «1 par», «3 unidades».
export function textoInsumo(cantidad: number, i: InsumoBase | null | undefined): string {
  const c = Math.abs(Number(cantidad))
  if (!i) return `${formatoNum(c)} unidades`
  if (i.tipo_uso === 'par') return `${formatoNum(c / 2)} ${c === 2 ? 'par' : 'pares'}`
  return `${formatoNum(c)} ${etiquetaBase(i, c)}`
}

// El servidor vive en hora universal: sin esto, después de las 7 p. m. en
// Colombia ya estaría «mañana» (y el 31, en el mes siguiente).
const ZONA = import.meta.server ? 'America/Bogota' : undefined
const dia = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: ZONA })

/// Primer instante de este mes (o de otro: -1 el pasado, 1 el siguiente).
export function inicioDeMes(delta = 0): Date {
  const [y, m] = dia(new Date()).split('-').map(Number) as [number, number]
  return import.meta.server ? new Date(Date.UTC(y, m - 1 + delta, 1, 5)) : new Date(y, m - 1 + delta, 1)
}

/// «hoy», «ayer», «12 dic» o «12 dic 2025».
export function fechaCorta(iso: string): string {
  const f = new Date(iso), hoy = new Date()
  if (dia(f) === dia(hoy)) return 'hoy'
  if (dia(f) === dia(new Date(hoy.getTime() - 864e5))) return 'ayer'
  const otroAno = dia(f).slice(0, 4) !== dia(hoy).slice(0, 4)
  return f.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: otroAno ? 'numeric' : undefined, timeZone: ZONA }).replace(/ de /g, ' ').replace('.', '')
}

export const ESTADOS: Record<string, string> = { en_progreso: 'En progreso', pausado: 'Pausado', terminado: 'Terminado' }
