<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number } }>()
const noExiste = computed(() => props.error?.statusCode === 404)
useHead({ title: 'NuditosCol', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <TiendaShell solo-es>
    <section style="max-width:560px;margin:0 auto;padding:clamp(60px,10vw,120px) 22px;text-align:center">
      <div style="font-size:64px">🧶</div>
      <h1 style="margin:12px 0 0;font-family:'Baloo 2',Nunito,sans-serif;font-weight:800;font-size:clamp(30px,5vw,44px);line-height:1.08;color:#4A443D">
        {{ noExiste ? 'Se nos soltó un punto' : 'Algo se enredó' }}
      </h1>
      <p style="margin:12px 0 26px;font-size:17px;line-height:1.6;color:#7d7368">
        {{ noExiste ? 'Esta página no existe o cambió de lugar.' : 'Tuvimos un problema al abrir esta página. Intenta de nuevo en un momento.' }}
      </p>
      <a href="/" style="display:inline-block;padding:14px 26px;border-radius:16px;background:#C06B86;color:#fff;font-weight:800">Ir al inicio</a>
      <p style="margin:20px 0 0;font-size:15px"><a href="/tienda-de-patrones" style="color:#C06B86;font-weight:700">Ver los patrones</a> · <a href="/calculadora-precio-amigurumi" style="color:#C06B86;font-weight:700">Calcular un precio</a></p>
    </section>
  </TiendaShell>
</template>
