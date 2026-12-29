import type { Ref } from 'vue'

// Entradas suaves de las páginas públicas. Se marcan en el HTML:
//   data-entra           → el elemento sube y aparece
//   data-entra="hijos"   → cada hijo directo, en cascada
// Los textos de la portada de color (PortadaHilo) entran solos.
// Al cambiar de página anima todo; en la primera carga solo lo que está más
// abajo, para no esconder lo que ya se está leyendo. Sin JavaScript, sin soporte
// o con «reducir movimiento», todo se ve normal desde el principio.
const PORTADA = '.ph-in :is(.ph-chip, .volver, h1, p, .boton)'

export function useEntradas(raiz: Ref<HTMLElement | null>) {
  const primeraCarga = !!useNuxtApp().isHydrating
  let ojo: IntersectionObserver | null = null

  onMounted(() => {
    const r = raiz.value
    if (!r?.animate || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const esperando = new Map<Element, Animation>()
    for (const el of r.querySelectorAll(`${PORTADA}, [data-entra]:not([data-entra="hijos"]), [data-entra="hijos"] > *`)) {
      if (primeraCarga && el.getBoundingClientRect().top < innerHeight) continue
      // `translate` y no `transform`: varias tarjetas usan transform al pasar el mouse.
      const a = el.animate(
        [{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }],
        { duration: 600, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'both' },
      )
      a.pause()
      esperando.set(el, a)
    }

    ojo = new IntersectionObserver((vistos) => {
      let n = 0
      for (const v of vistos) {
        const a = v.isIntersecting && esperando.get(v.target)
        if (!a) continue
        ojo!.unobserve(v.target)
        esperando.delete(v.target)
        a.effect!.updateTiming({ delay: Math.min(n++, 8) * 65 })
        a.onfinish = () => a.cancel() // no deja ningún estilo puesto
        a.play()
      }
    }, { rootMargin: '0px 0px -5% 0px' })
    // Dos cuadros: el cambio de página primero sube el scroll.
    requestAnimationFrame(() => requestAnimationFrame(() => esperando.forEach((_, el) => ojo?.observe(el))))
  })
  onBeforeUnmount(() => { ojo?.disconnect(); ojo = null })
}

// Al pasar entre plantillas distintas (de la tienda a Ayuda, del login a la app)
// Nuxt no corre pageTransition: la plantilla nueva se pone la clase al nacer.
export function useEntradaPlantilla() {
  const entrando = ref(import.meta.client && !useNuxtApp().isHydrating)
  onMounted(() => { if (entrando.value) setTimeout(() => { entrando.value = false }, 600) })
  return entrando
}
