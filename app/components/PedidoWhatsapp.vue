<script setup lang="ts">
// Cotizador del catálogo: arma el pedido y lo manda por WhatsApp. Sin producto
// es un pedido personalizado. Nada de lo que se escribe aquí se guarda.
const props = defineProps<{ producto?: ProductoCatalogo | null }>()

const { data: whatsapp } = await useWhatsappCatalogo()
const f = reactive({ cantidad: 1, detalles: '', fecha: '', ciudad: '', nombre: '' })
const hoy = ref('')
onMounted(() => { hoy.value = new Date().toLocaleDateString('en-CA') })

const pago = computed(() => props.producto?.precio != null ? repartirPago(Number(props.producto.precio), f.cantidad) : null)
const desde = computed(() => props.producto?.precio_desde ? 'desde ' : '')
const enlace = computed(() => enlaceWhatsapp(whatsapp.value, mensajePedido({ producto: props.producto ?? null, ...f }, SITIO)))

// Un pedido personalizado sin descripción no dice nada.
const falta = ref(false)
watch(() => f.detalles, () => { falta.value = false })
function revisar(e: Event) {
  if (props.producto || f.detalles.trim()) return
  e.preventDefault()
  falta.value = true
}
</script>

<template>
  <div class="ped">
    <div class="ped-fila">
      <span class="ped-et">¿Cuántos quieres?</span>
      <div class="ped-cant">
        <button type="button" aria-label="Quitar uno" :disabled="f.cantidad <= 1" @click="f.cantidad--">−</button>
        <output aria-live="polite">{{ f.cantidad }}</output>
        <button type="button" aria-label="Agregar uno" :disabled="f.cantidad >= 99" @click="f.cantidad++">+</button>
      </div>
    </div>

    <label class="ped-et">{{ producto ? 'Colores o detalles' : '¿Qué te gustaría que te tejamos?' }} <small v-if="producto">(opcional)</small>
      <textarea v-model="f.detalles" rows="3" maxlength="600" :placeholder="producto ? 'Ej. que sea lila y con un lacito' : 'Ej. mi perrito café con blanco, de unos 15 cm'" />
    </label>
    <p v-if="falta" class="ped-error" role="alert">Cuéntanos qué te gustaría para poder cotizarlo.</p>

    <div class="ped-dos">
      <label class="ped-et">¿Para cuándo? <small>(opcional)</small><input v-model="f.fecha" type="date" :min="hoy"></label>
      <label class="ped-et">Ciudad de entrega <small>(opcional)</small><input v-model="f.ciudad" type="text" maxlength="60" autocomplete="address-level2"></label>
    </div>
    <label class="ped-et">Tu nombre <small>(opcional)</small><input v-model="f.nombre" type="text" maxlength="60" autocomplete="given-name"></label>

    <div class="ped-pago">
      <div v-if="pago" class="ped-total"><span>Total</span><strong>{{ desde }}{{ pesos(pago.total) }}</strong></div>
      <div><span>50% para iniciar</span><strong>{{ pago ? desde + pesos(pago.inicio) : 'según cotización' }}</strong></div>
      <div><span>50% al momento de la entrega</span><strong>{{ pago ? desde + pesos(pago.entrega) : 'según cotización' }}</strong></div>
    </div>

    <a :href="enlace" target="_blank" rel="noopener" class="ped-btn" @click="revisar">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2c0 1.300.9 2.500 1 2.700s1.900 2.800 4.500 3.900c1.700.7 2.300.8 3.100.7.5-.1 1.500-.6 1.700-1.200s.2-1.100.2-1.200-.300-.200-.500-.300Z" /></svg>
      Pedir por WhatsApp
    </a>
    <p class="ped-nota">Se abre WhatsApp con tu pedido escrito; solo tienes que enviarlo. Maira te confirma el precio final, el envío y el tiempo de entrega. Aquí no pagas nada.</p>
  </div>
</template>

<style scoped>
.ped { display: grid; gap: 14px; padding: 20px; border-radius: 24px; background: #fff; border: 1px solid #ECE3D6; color: #4A443D; }
.ped-fila { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ped-et { display: block; font-size: 14px; font-weight: 800; }
.ped-et small { font-weight: 600; font-size: 12px; color: #857a6d; }
.ped-et input, .ped-et textarea { display: block; width: 100%; min-width: 0; margin-top: 6px; padding: 11px 13px; border: 1.5px solid #ECE3D6; border-radius: 14px; background: #FDFAF5; font: 600 16px Nunito, sans-serif; color: #4A443D; outline: none; }
.ped-et input { height: 48px; appearance: none; -webkit-appearance: none; }
.ped-et textarea { resize: vertical; }
.ped-et input:focus, .ped-et textarea:focus { border-color: #C06B86; }
.ped-et ::placeholder { color: #A69C90; font-weight: 500; }
.ped-dos { display: grid; gap: 14px; }
@media (min-width: 480px) { .ped-dos { grid-template-columns: 1fr 1fr; } }
.ped-cant { display: flex; align-items: center; gap: 4px; }
.ped-cant button { width: 44px; height: 44px; border-radius: 14px; border: 1.5px solid #ECE3D6; background: #FDFAF5; font-size: 22px; font-weight: 700; line-height: 1; color: #C06B86; cursor: pointer; }
.ped-cant button:disabled { opacity: .4; cursor: default; }
.ped-cant output { min-width: 40px; text-align: center; font-size: 19px; font-weight: 800; }
.ped-pago { display: grid; gap: 8px; padding: 14px 16px; border-radius: 16px; background: #F9EFE6; font-size: 15px; }
.ped-pago div { display: flex; justify-content: space-between; gap: 12px; }
.ped-pago strong { white-space: nowrap; }
.ped-total { padding-bottom: 8px; border-bottom: 1px dashed #dccbb8; font-size: 17px; }
.ped-total strong { color: #A94F6D; }
.ped-btn { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 16px; border-radius: 18px; background: #1F7A4D; color: #fff; font-size: 17px; font-weight: 800; box-shadow: 0 14px 26px -14px rgba(31,122,77,.9); transition: transform .18s ease; }
.ped-btn:hover { transform: translateY(-2px); }
.ped-nota { margin: 0; font-size: 13px; line-height: 1.5; color: #7d7368; }
.ped-error { margin: -6px 0 0; font-size: 14px; font-weight: 700; color: #B03A2E; }
</style>
