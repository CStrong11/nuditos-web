// En qué parte del estante va un hilo, según su color. Se calcula en OKLCH, que
// separa los tonos parecido a como los ve el ojo (un rosado no cae en rojos).

export const FAMILIAS = ['Blancos y crudos', 'Amarillos', 'Naranjas', 'Rosados', 'Rojos', 'Morados', 'Azules', 'Verdes', 'Cafés y beiges', 'Grises', 'Negros', 'Sin color'] as const
export type Familia = typeof FAMILIAS[number]

/// Claridad (0-1), intensidad y tono (0-360) de un color #rgb o #rrggbb.
function oklch(color: string | null | undefined): { l: number, c: number, h: number } | null {
  let x = color?.trim().replace(/^#/, '') ?? ''
  if (/^[0-9a-f]{3}$/i.test(x)) x = [...x].map(d => d + d).join('')
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(x)) return null
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(x.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S
  const z = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S
  return { l: 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, c: Math.hypot(a, z), h: (Math.atan2(z, a) * 180 / Math.PI + 360) % 360 }
}

// Antes el color se podía escribir con palabras («azul rey»), y muchos hilos lo
// llevan en el nombre. Sin código de color, eso alcanza para saber su repisa.
const PALABRAS: [RegExp, Familia][] = [
  [/vinotinto|\brojo|cereza|carmes/, 'Rojos'],
  [/amarill|mostaza|dorad|lim[oó]n|yellow/, 'Amarillos'],
  [/naranja|anaranjad|orange|mandarina/, 'Naranjas'],
  [/ros[ae]\b|rosad|fucsia|coral|salm[oó]n|pink|chicle/, 'Rosados'],
  [/morad|lila|violeta|lavanda|p[uú]rpura|purple/, 'Morados'],
  [/azul|celeste|turquesa|\bblue\b/, 'Azules'],
  [/verde|menta|oliva|green/, 'Verdes'],
  [/caf[eé]|marr[oó]n|beige|chocolate|terracota|\bpiel\b|brown|camel/, 'Cafés y beiges'],
  [/blanc|crudo|marfil|hueso|white|crema/, 'Blancos y crudos'],
  [/\bgris|plata|gr[ae]y/, 'Grises'],
  [/negr|black/, 'Negros'],
  [/\bred\b/, 'Rojos'],
]
const porPalabra = (t: string | null | undefined) => PALABRAS.find(([r]) => r.test((t ?? '').toLowerCase()))?.[1]

/// Manda el código de color guardado; si no hay, lo que digan el color o el nombre.
export function familiaColor(color: string | null | undefined, nombre?: string): Familia {
  const x = oklch(color)
  if (!x) return porPalabra(color) ?? porPalabra(nombre) ?? 'Sin color'
  const { l, c, h } = x, calido = h > 55 && h < 115
  if (l < 0.24 || (c < 0.025 && l < 0.4)) return 'Negros'
  if (l > 0.88 && (c < 0.018 || (calido && c < 0.06))) return 'Blancos y crudos'
  if (c < 0.022) return 'Grises'
  if (h >= 30 && h < 100 && (c < 0.085 || l < 0.6) && !(h < 40 && c > 0.13)) return 'Cafés y beiges'
  if (h >= 330 || h < 40) {
    if (h >= 5 && h < 40 && (l < 0.62 || c > 0.19)) return 'Rojos'
    return h > 33 && h < 40 ? 'Naranjas' : 'Rosados'
  }
  if (h < 72) return 'Naranjas'
  if (h < 112) return 'Amarillos'
  if (h < 178) return 'Verdes'
  return h < 282 ? 'Azules' : 'Morados'
}

/// El código que la persona escribió a mano (el número de la carta, por ejemplo),
/// cuando no es un color que se pueda pintar.
export const codigoColor = (color: string | null | undefined) => /\d/.test(color ?? '') && !oklch(color) ? color!.trim() : ''

/// Del más claro al más oscuro.
export const claridad = (color: string | null | undefined) => oklch(color)?.l ?? 0
