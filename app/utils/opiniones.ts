export interface Opinion {
  id: string
  nombre: string
  estrellas: number
  comentario: string | null
  creado_en: string
}

// Un decimal, como lo muestra la página y como se le declara a Google.
export function promedio(opiniones: Pick<Opinion, 'estrellas'>[]): number {
  if (!opiniones.length) return 0
  return Math.round((opiniones.reduce((s, o) => s + o.estrellas, 0) / opiniones.length) * 10) / 10
}
