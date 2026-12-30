<script setup lang="ts">
// Opiniones de quienes recibieron el patrón. Todas las que cuentan para el
// promedio se pueden leer aquí: Google lo exige.
const props = defineProps<{ opiniones: Opinion[] }>()
const { t, idioma } = useTiendaI18n()
const PRIMERAS = 6
const todas = ref(false)
const vistas = computed(() => todas.value ? props.opiniones : props.opiniones.slice(0, PRIMERAS))
const media = computed(() => promedio(props.opiniones))
const COLORES = ['#F6D7E0', '#DCEDD8', '#FBE9C9', '#D6E6F2']
const fecha = (iso: string) => new Date(iso).toLocaleDateString(idioma.value === 'es' ? 'es-CO' : idioma.value, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })
</script>

<template>
  <section id="opiniones" class="op">
    <div class="borde" aria-hidden="true">
      <img src="/personajes/pinguino-rosa.svg" alt="" width="340" height="268">
      <div class="hebra" />
    </div>
    <h2>{{ t.opTit }}</h2>
    <p class="resumen">
      <strong>{{ media.toLocaleString(idioma, { minimumFractionDigits: 1 }) }}</strong>
      <Estrellas :valor="media" :tam="24" />
      <span>{{ opiniones.length }} {{ opiniones.length === 1 ? t.opUna : t.opVarias }}</span>
    </p>
    <p class="nota">{{ t.opNota }}</p>
    <ul>
      <li v-for="(o, i) in vistas" :key="o.id" :style="{ background: COLORES[i % 4] }">
        <span class="nota-estrellas"><Estrellas :valor="o.estrellas" :tam="17" /></span>
        <p v-if="o.comentario" class="texto">{{ o.comentario }}</p>
        <div class="quien">
          <span class="inicial" aria-hidden="true">{{ [...o.nombre][0]?.toLocaleUpperCase() }}</span>
          <div><strong>{{ o.nombre }}</strong><time :datetime="o.creado_en">{{ fecha(o.creado_en) }}</time></div>
        </div>
      </li>
    </ul>
    <button v-if="opiniones.length > PRIMERAS && !todas" type="button" @click="todas = true">{{ t.opTodas }}</button>
  </section>
</template>

<style scoped>
.op { margin-top: clamp(40px, 6vw, 64px); scroll-margin-top: 90px; }
/* La misma hebra de las portadas, con un personaje asomado detrás. */
.borde { position: relative; height: 104px; margin-bottom: 26px; overflow: hidden; }
.borde img { position: absolute; right: clamp(16px, 6vw, 70px); bottom: 2px; width: 124px; height: auto; }
.hebra { position: absolute; left: 0; right: 0; bottom: 0; height: 48px; border-radius: 0 0 6px 6px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='48'%3E%3Cpath d='M0 48V24C60 0 60 0 120 24S180 48 240 24V48Z' fill='%23FCF7EF'/%3E%3Cg fill='none' stroke-width='9'%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' stroke='%23C06B86'/%3E%3Cpath d='M-240 24C-180 0 -180 0 -120 24S-60 48 0 24S60 0 120 24S180 48 240 24S300 0 360 24S420 48 480 24' pathLength='720' stroke='%23E3A2B7' stroke-dasharray='2.5 5'/%3E%3C/g%3E%3C/svg%3E") repeat-x center top; }
h2 { margin: 0; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: clamp(26px, 3.6vw, 36px); line-height: 1.1; letter-spacing: -.02em; color: #4A443D; }
.resumen { margin: 12px 0 0; display: flex; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 16px; font-weight: 700; color: #6b6258; }
.resumen strong { font-family: 'Baloo 2', Nunito, sans-serif; font-size: 44px; line-height: .9; color: #4A443D; }
.nota { margin: 10px 0 0; font-size: 14px; color: #7d7368; }
ul { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr)); }
li { display: flex; flex-direction: column; align-items: flex-start; border-radius: 26px; padding: 22px; }
.nota-estrellas { padding: 6px 12px 7px; border-radius: 999px; background: #fff; line-height: 1; }
.texto { margin: 14px 0 0; white-space: pre-line; overflow-wrap: anywhere; font-size: 16px; line-height: 1.55; color: #4A443D; }
.quien { margin-top: auto; padding-top: 18px; display: flex; align-items: center; gap: 11px; min-width: 0; max-width: 100%; }
.quien > div { min-width: 0; overflow-wrap: anywhere; }
.inicial { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 999px; background: #fff; font-family: 'Baloo 2', Nunito, sans-serif; font-weight: 800; font-size: 19px; color: #A94F6D; }
.quien strong { display: block; font-size: 15px; line-height: 1.2; color: #4A443D; }
.quien time { font-size: 13px; color: #57494c; }
button { margin-top: 20px; padding: 13px 24px; border: 1.5px solid #ECE3D6; border-radius: 16px; background: #fff; font-size: 15px; font-weight: 800; color: #A94F6D; cursor: pointer; }
</style>
