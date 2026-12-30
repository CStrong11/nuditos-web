// Registrar varios materiales de una vez: hilos e insumos vistos de la misma
// forma, con las mismas conversiones que sus pantallas de detalle.

/// Una forma de escribir la cantidad. `factor` = cuánto vale 1 en la medida del inventario.
export interface ModoMaterial { id: string, label: string, uno: string, factor: number, paso: number }

export interface Material {
  clave: string // «h:id» o «i:id»
  tipo: 'hilo' | 'insumo'
  id: string
  nombre: string
  marca: string | null
  color: string | null
  imagen: string | null
  disponible: number
  minimo: number
  base: string
  modos: ModoMaterial[]
  /// Costo de 1 en la medida del inventario; null si le falta el precio.
  costo: number | null
}

export interface LineaRegistro { clave: string, modo: string, cantidad: number | null }

const pasoDe = (u: string) => u === 'kg' ? 0.1 : u === 'g' || u === 'm' || u === 'cm' ? 5 : 1

export function materialDeHilo(h: any): Material {
  const peso = Number(h.peso_por_ovillo) || 0, metros = Number(h.metros_por_ovillo) || 0
  const u = h.unidad || 'g', enG = u === 'g', enM = u === 'm'
  const porOvillo = enG ? peso : enM ? metros : 0
  const modos: ModoMaterial[] = [{ id: 'unidad', label: u, uno: u, factor: 1, paso: pasoDe(u) }]
  if ((enG || enM) && peso && metros) {
    const otra = enG ? 'm' : 'g'
    modos.push({ id: 'alterna', label: otra, uno: otra, factor: enG ? peso / metros : metros / peso, paso: pasoDe(otra) })
  }
  if (porOvillo) modos.push({ id: 'ovillo', label: 'ovillos', uno: 'ovillo', factor: porOvillo, paso: 0.5 })
  return {
    clave: `h:${h.id}`, tipo: 'hilo', id: h.id, nombre: h.nombre, marca: h.marca, color: h.color, imagen: h.imagen_url,
    disponible: Number(h.cantidad_actual) || 0, minimo: Number(h.cantidad_minima) || 0, base: u, modos,
    costo: h.costo != null && porOvillo ? Number(h.costo) / porOvillo : null,
  }
}

export function materialDeInsumo(i: any): Material {
  const pieza = etiquetaPieza(i.tipo_uso, 2, i.unidad)
  const modos: ModoMaterial[] = [{ id: 'pieza', label: pieza, uno: etiquetaPieza(i.tipo_uso, 1, i.unidad), factor: unidadesPorPieza(i.tipo_uso), paso: pasoDe(pieza) }]
  if (i.tipo_uso === 'par') modos.push({ id: 'unidad', label: 'unidades', uno: 'unidad', factor: 1, paso: 1 })
  const paquete = Number(i.unidades_por_paquete) || 0
  if (paquete > 0) modos.push({ id: 'paquete', label: 'paquetes', uno: 'paquete', factor: paquete, paso: 0.5 })
  return {
    clave: `i:${i.id}`, tipo: 'insumo', id: i.id, nombre: i.nombre, marca: i.marca, color: i.color, imagen: i.imagen_url,
    disponible: Number(i.cantidad_actual) || 0, minimo: Number(i.cantidad_minima) || 0, base: etiquetaBase(i), modos,
    costo: costoUnitarioInsumo(i),
  }
}

/// Una cantidad del inventario escrita en una de sus formas: «12 pares», «68 g».
export function enModo(base: number, m: ModoMaterial): string {
  const n = Math.round((base / m.factor) * 100) / 100
  return `${formatoNum(n)} ${n === 1 ? m.uno : m.label}`
}

/// Minutos para leer: «45 min», «2 h», «1 h 30 min».
export function duracion(minutos: number): string {
  const t = Math.round(Number(minutos) || 0), h = Math.floor(t / 60), m = t % 60
  return [h ? `${h} h` : '', m || !h ? `${m} min` : ''].filter(Boolean).join(' ')
}
