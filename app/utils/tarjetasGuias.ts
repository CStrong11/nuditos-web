import type { TarjetaColor } from '~/components/TarjetasColor.vue'

// La calculadora y todas las guías, para la página de guías y el blog.
export const TARJETAS_GUIAS: TarjetaColor[] = [
  { a: '/calculadora-precio-amigurumi', emoji: '🧮', titulo: 'Calculadora de precio', texto: 'Pon tus materiales y tus horas, y mira cuánto cobrar.', pie: 'Hacer la cuenta' },
  ...GUIAS.map(g => ({ a: `/guias/${g.slug}`, emoji: g.emoji, titulo: g.titulo, texto: g.descripcion, pie: `${g.minutos} min de lectura` })),
]
