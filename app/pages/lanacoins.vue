<script setup lang="ts">
useHead({ title: 'LanaCoins — NuditosCol' })

const { saldo, misiones, reclamadas, cumplidas, movimientos, codigo, cargando, cargar, cargarCodigo, reclamar, canjear } = useLanaCoins()

// Animación de moneda (estilo Mario) al ganar LanaCoins.
const pop = ref<number | null>(null)
function animarMoneda(cantidad: number) {
  pop.value = cantidad
  setTimeout(() => { pop.value = null }, 1100)
}

// Etiqueta amigable para cada movimiento del historial.
const tituloMision = computed(() => Object.fromEntries(misiones.value.map((m: any) => [m.clave, m.titulo])))
function etiquetaMov(m: any): string {
  switch (m.motivo) {
    case 'referido': return 'Invitaste a una amiga'
    case 'referido_activo': return 'Tu referida se suscribió'
    case 'bono_bienvenida': return 'Bono de bienvenida'
    case 'mision': return `Misión: ${tituloMision.value[m.referencia] || m.referencia}`
    case 'compra_patron': return 'Compra de patrón'
    case 'suscripcion': return 'Pago de suscripción'
    case 'canje_dias': return 'Canje por días de acceso'
    default: return m.motivo
  }
}
function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}

const PAQUETES = [
  { dias: 7, costo: 150 },
  { dias: 15, costo: 300 },
  { dias: 30, costo: 500 },
]

const mensaje = ref<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
function avisar(tipo: 'ok' | 'error', texto: string) {
  mensaje.value = { tipo, texto }
  setTimeout(() => { if (mensaje.value?.texto === texto) mensaje.value = null }, 3500)
}

onMounted(async () => {
  await cargar()
  cargarCodigo()
})

const enlaceReferido = computed(() => {
  if (!codigo.value) return ''
  const base = import.meta.client && location.hostname.endsWith('nuditoscol.com')
    ? 'https://app.nuditoscol.com' : (import.meta.client ? location.origin : '')
  return `${base}/login?ref=${codigo.value}`
})

async function onReclamar(clave: string) {
  const r = await reclamar(clave)
  if (r?.ok) { animarMoneda(r.recompensa); cargar(true) }
  else avisar('error', r?.error || 'Aún no cumples esta misión')
}

const canjeando = ref<number | null>(null)
async function onCanjear(dias: number, costo: number) {
  if (saldo.value < costo) { avisar('error', 'Te faltan LanaCoins para este canje'); return }
  canjeando.value = dias
  const r = await canjear(dias)
  canjeando.value = null
  if (r?.ok) { avisar('ok', `¡Canjeaste ${dias} días de acceso! 💛`); cargar(true) }
  else avisar('error', r?.error || 'No se pudo canjear')
}

const copiado = ref(false)
async function copiar() {
  try {
    await navigator.clipboard.writeText(enlaceReferido.value)
    copiado.value = true
    setTimeout(() => { copiado.value = false }, 2000)
  } catch { /* noop */ }
}
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 pt-5">
    <!-- Saldo -->
    <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rosa to-[#A85574] p-6 text-center text-white shadow-sm">
      <p class="text-sm font-medium opacity-90">Tus LanaCoins</p>
      <p class="mt-1 flex items-center justify-center gap-2 text-5xl font-extrabold" :class="pop !== null ? 'nd-bump' : ''">
        <LanaCoin :size="44" /> {{ cargando ? '…' : saldo }}
      </p>
      <p class="mt-1 text-sm opacity-90">Gánalas y canjéalas por días de acceso</p>
      <div v-if="pop !== null" class="nd-moneda">
        <LanaCoin :size="28" /> +{{ pop }}
      </div>
    </section>

    <p
      v-if="mensaje"
      class="mt-4 rounded-xl px-4 py-3 text-sm font-medium"
      :class="mensaje.tipo === 'ok' ? 'bg-verde-bg text-verde-text' : 'bg-rosa-pastel text-rosa'"
    >
      {{ mensaje.texto }}
    </p>

    <!-- Canje -->
    <section class="mt-6">
      <h2 class="mb-2 text-lg font-bold text-texto">Canjea por días</h2>
      <div class="grid grid-cols-3 gap-3">
        <button
          v-for="p in PAQUETES"
          :key="p.dias"
          class="rounded-2xl border border-borde bg-blanco p-4 text-center transition disabled:opacity-40"
          :class="saldo >= p.costo ? 'hover:border-rosa' : ''"
          :disabled="canjeando !== null"
          @click="onCanjear(p.dias, p.costo)"
        >
          <p class="text-2xl font-extrabold text-texto">{{ p.dias }}</p>
          <p class="text-xs text-texto2">días</p>
          <p class="mt-2 flex items-center justify-center gap-1 text-sm font-bold text-rosa"><LanaCoin :size="16" /> {{ p.costo }}</p>
        </button>
      </div>
    </section>

    <!-- Misiones -->
    <section class="mt-8">
      <h2 class="mb-2 text-lg font-bold text-texto">Misiones</h2>
      <div class="space-y-2">
        <div
          v-for="m in misiones"
          :key="m.clave"
          class="flex items-center gap-3 rounded-2xl border border-borde bg-blanco p-3"
        >
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-texto">{{ m.titulo }}</p>
            <p class="text-xs text-texto2">{{ m.descripcion }}</p>
          </div>
          <span class="shrink-0 text-sm font-bold text-rosa">+{{ m.recompensa }}</span>
          <span v-if="reclamadas.has(m.clave)" class="shrink-0 rounded-full bg-verde-bg px-3 py-1.5 text-xs font-semibold text-verde-text">
            ✓ Lista
          </span>
          <button
            v-else-if="cumplidas.has(m.clave)"
            class="shrink-0 rounded-xl bg-rosa px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            @click="onReclamar(m.clave)"
          >
            Reclamar
          </button>
          <span v-else class="shrink-0 rounded-full bg-crema px-3 py-1.5 text-xs font-semibold text-texto2/70">
            🔒 Pendiente
          </span>
        </div>
      </div>
    </section>

    <!-- Referidos -->
    <section class="mt-8">
      <h2 class="mb-2 text-lg font-bold text-texto">Invita y gana</h2>
      <div class="rounded-2xl border border-borde bg-blanco p-4">
        <p class="text-sm text-texto2">
          Comparte tu enlace. Cuando una amiga se registre ganas <strong class="text-rosa">+50</strong>,
          y si se suscribe <strong class="text-rosa">+150</strong> más. Ella recibe <strong class="text-rosa">+30</strong> de bienvenida. 🧶
        </p>
        <div class="mt-3 flex items-center gap-2">
          <code class="flex-1 truncate rounded-xl bg-crema px-3 py-2.5 text-sm text-texto">{{ enlaceReferido || 'Generando…' }}</code>
          <button
            class="shrink-0 rounded-xl bg-rosa px-4 py-2.5 text-sm font-semibold text-white"
            :disabled="!enlaceReferido"
            @click="copiar"
          >
            {{ copiado ? '¡Copiado!' : 'Copiar' }}
          </button>
        </div>
        <p v-if="codigo" class="mt-2 text-xs text-texto2">Tu código: <strong>{{ codigo }}</strong></p>
      </div>
    </section>

    <!-- Cómo ganar más -->
    <section class="mt-8">
      <div class="rounded-2xl bg-crema p-4 text-sm text-texto2">
        <p class="font-semibold text-texto">¿Cómo gano más LanaCoins?</p>
        <ul class="mt-2 space-y-1">
          <li>🛍️ Comprar un patrón te da <strong class="text-rosa">+25</strong> y <strong class="text-rosa">30 días</strong> de acceso.</li>
          <li>💳 Pagar/renovar tu suscripción: <strong class="text-rosa">+100</strong>.</li>
          <li>🎯 Completa las misiones de arriba.</li>
          <li>👯 Invita amigas con tu enlace.</li>
        </ul>
      </div>
    </section>

    <!-- Historial de movimientos -->
    <section class="mt-8">
      <h2 class="mb-2 text-lg font-bold text-texto">Historial</h2>
      <div v-if="!movimientos.length" class="rounded-2xl border border-dashed border-borde bg-blanco p-6 text-center text-sm text-texto2">
        Aún no tienes movimientos. ¡Completa una misión para empezar! 🧶
      </div>
      <div v-else class="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-blanco">
        <div v-for="m in movimientos" :key="m.id" class="flex items-center gap-3 px-4 py-3">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-texto">{{ etiquetaMov(m) }}</p>
            <p class="text-xs text-texto2">{{ fechaCorta(m.creado_en) }}</p>
          </div>
          <span
            class="flex shrink-0 items-center gap-1 text-sm font-bold"
            :class="m.cantidad >= 0 ? 'text-verde-text' : 'text-rosa'"
          >
            {{ m.cantidad >= 0 ? '+' : '' }}{{ m.cantidad }} <LanaCoin :size="15" />
          </span>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* Moneda que sube y se desvanece al ganar LanaCoins (estilo Mario). */
.nd-moneda {
  position: absolute;
  left: 50%;
  top: 44%;
  transform: translateX(-50%);
  font-size: 30px;
  font-weight: 800;
  color: #fff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, .25);
  pointer-events: none;
  animation: nd-moneda-sube 1.1s cubic-bezier(.22, .9, .3, 1) forwards;
}
@keyframes nd-moneda-sube {
  0%   { opacity: 0; transform: translate(-50%, 14px) scale(.7); }
  25%  { opacity: 1; transform: translate(-50%, -4px) scale(1.15); }
  100% { opacity: 0; transform: translate(-50%, -64px) scale(1); }
}
.nd-bump { animation: nd-bump 0.5s ease; }
@keyframes nd-bump {
  0%, 100% { transform: scale(1); }
  40% { transform: scale(1.18); }
}
@media (prefers-reduced-motion: reduce) {
  .nd-moneda, .nd-bump { animation: none; }
}
</style>
