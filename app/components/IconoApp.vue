<script setup lang="ts">
// Iconos de línea de la app: un solo trazo y el color del texto que los rodea.
const TRAZOS = {
  inicio: 'M3.5 11.5L12 4l8.5 7.5M6 9.6V20h12V9.6M10 20v-5.5h4V20',
  hilos: 'M3.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M5.2 8.6c4-1.9 8.2-1.5 11.7 1.2M3.7 13.6c4.2-2.5 9.3-2.2 13.5.9M17.3 16.5c1.3 2.1 2.5 2.6 4.2 2.2',
  insumos: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9.3 9.3v.01M14.7 9.3v.01M9.3 14.7v.01M14.7 14.7v.01',
  proyectos: 'M4 9.5h16l-1.7 10.5H5.7zM8 9.5c0-6.5 8-6.5 8 0M9.5 13v3.5M14.5 13v3.5',
  resumen: 'M5 20v-6M12 20V5M19 20V10',
  perfil: 'M8.2 8.5a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0-7.6 0M4.5 20c1-7.5 14-7.5 15 0',
  volver: 'M19 12H5M11 6l-6 6 6 6',
  sigue: 'M9 5l7 7-7 7',
  baja: 'M5 9l7 7 7-7',
  mas: 'M12 5v14M5 12h14',
  usar: 'M4 6.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M4 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M8.7 8L20 17.5M8.7 16L20 6.5',
  editar: 'M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5',
  basura: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10.3 11v5M13.7 11v5',
  puntos: 'M5.5 12v.01M12 12v.01M18.5 12v.01',
  alerta: 'M12 4L2.8 20h18.4zM12 10v4.5M12 17.3v.01',
  reloj: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 7.5V12l3 2',
  correo: 'M3.5 6h17v12.5h-17zM4 6.5l8 6.5 8-6.5',
  fecha: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7',
  plan: 'M3 6h18v12.5H3zM3 10.5h18M6.5 15h4',
  recorrido: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M15.5 8.5l-2 5-5 2 2-5z',
  ayuda: 'M4 5h16v11.5h-8.5L7 20v-3.5H4zM8.5 10.7v.01M12 10.7v.01M15.5 10.7v.01',
  candado: 'M5.5 11h13v9h-13zM8.5 11V8c0-4.7 7-4.7 7 0v3',
  camara: 'M3.5 7.5h4L9 5h6l1.5 2.5h4V19h-17zM8.7 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0',
  telefono: 'M7 3h10v18H7zM11 18h2',
  lista: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5v.01M4.5 12v.01M4.5 17.5v.01',
  estante: 'M3.5 3.5v17M20.5 3.5v17M3.5 11h17M3.5 19.5h17M7.2 8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M13.6 16.4a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
  buscar: 'M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.3 15.3L20.5 20.5',
  listo: 'M5 12.5l4.5 4.5L19 7.5',
  cerrar: 'M6 6l12 12M18 6L6 18',
} as const
type NombreIcono = keyof typeof TRAZOS
withDefaults(defineProps<{ n: NombreIcono, z?: number }>(), { z: 22 })
</script>

<template>
  <svg :width="z" :height="z" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0"><path :d="TRAZOS[n]" /></svg>
</template>
