<script setup lang="ts">
const supabase = useSupabaseClient()
const user = useSupabaseUser()

// Saldo de LanaCoins para la tarjeta de acceso.
const lanaSaldo = ref<number | null>(null)
onMounted(async () => {
  const { data } = await supabase.rpc('lanacoins_saldo')
  lanaSaldo.value = (data as number) ?? 0
})
const { iniciarTour } = useTour()

const { data: perfil, refresh } = await useAsyncData('perfil', async () => {
  const { data } = await supabase.from('perfiles').select('*').single()
  return data as any
})

const displayName = computed(() =>
  perfil.value?.nombre
  ?? user.value?.user_metadata?.full_name
  ?? user.value?.user_metadata?.nombre
  ?? 'Tejedora',
)

const iniciales = computed(() => {
  const parts = String(displayName.value).split(' ')
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
  return String(displayName.value).slice(0, 2).toUpperCase()
})

const mensaje = ref<string | null>(null)
const esError = ref(false)

function avisar(texto: string, error = false) {
  mensaje.value = texto
  esError.value = error
  setTimeout(() => { mensaje.value = null }, 4000)
}

// Todos los updates a perfiles llevan WHERE id = uid (el proyecto lo exige).
async function actualizarPerfil(campos: Record<string, any>) {
  const { error } = await supabase.from('perfiles').update(campos).eq('id', userID(user.value))
  if (error) throw error
  await refresh()
}

// --- Valor hora (para la mano de obra de los proyectos) ---
const { set: setValorHora } = useValorHora()
const editandoValorHora = ref(false)
const valorHora = ref<number | null>(perfil.value?.valor_hora ?? null)

function editarValorHora() {
  valorHora.value = perfil.value?.valor_hora ?? null
  editandoValorHora.value = true
}

async function guardarValorHora() {
  const v = valorHora.value != null && Number(valorHora.value) > 0 ? Number(valorHora.value) : null
  try {
    await actualizarPerfil({ valor_hora: v })
    setValorHora(v) // sincroniza el banner de "define tu valor hora"
    editandoValorHora.value = false
    avisar('Valor por hora guardado')
  } catch (e: any) {
    avisar(e.message, true)
  }
}

// --- Seguridad: cambiar contraseña ---
const editandoPassword = ref(false)
const nuevaPassword = ref('')
const confirmarPassword = ref('')
const guardandoPassword = ref(false)

async function cambiarPassword() {
  if (nuevaPassword.value.length < 6) { avisar('La contraseña debe tener al menos 6 caracteres', true); return }
  if (nuevaPassword.value !== confirmarPassword.value) { avisar('Las contraseñas no coinciden', true); return }
  guardandoPassword.value = true
  const { error } = await supabase.auth.updateUser({ password: nuevaPassword.value })
  guardandoPassword.value = false
  if (error) { avisar(error.message, true); return }
  nuevaPassword.value = ''
  confirmarPassword.value = ''
  editandoPassword.value = false
  avisar('Contraseña actualizada')
}

// --- Seguridad: cambiar correo ---
const editandoEmail = ref(false)
const nuevoEmail = ref('')
const guardandoEmail = ref(false)

async function cambiarEmail() {
  const email = nuevoEmail.value.trim()
  if (!/.+@.+\..+/.test(email)) { avisar('Ingresa un correo válido', true); return }
  guardandoEmail.value = true
  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${location.origin}/confirm` },
  )
  guardandoEmail.value = false
  if (error) { avisar(error.message, true); return }
  nuevoEmail.value = ''
  editandoEmail.value = false
  avisar('Te enviamos un correo para confirmar el cambio.')
}

// --- Nombre / username ---
const editandoNombre = ref(false)
const nuevoNombre = ref('')
const editandoUsername = ref(false)
const nuevoUsername = ref('')

async function guardarNombre() {
  try {
    await actualizarPerfil({ nombre: nuevoNombre.value })
    editandoNombre.value = false
  } catch (e: any) {
    avisar(e.message, true)
  }
}

async function guardarUsername() {
  const limpio = nuevoUsername.value.toLowerCase().replace(/[^a-z0-9._]/g, '')
  if (!limpio) { editandoUsername.value = false; return }
  try {
    await actualizarPerfil({ username: limpio })
    editandoUsername.value = false
  } catch (e: any) {
    avisar(
      e.message?.includes('duplicate') || e.message?.includes('unique')
        ? 'Ese nombre de usuario ya está en uso.'
        : e.message,
      true,
    )
  }
}

// --- Avatar ---
const subiendoAvatar = ref(false)

async function cambiarAvatar(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  subiendoAvatar.value = true
  try {
    const url = await subirImagen(supabase, 'avatars', userID(user.value), 'avatar', file)
    await actualizarPerfil({ avatar_url: url })
  } catch (err: any) {
    avisar(err.message, true)
  } finally {
    subiendoAvatar.value = false
  }
}

// --- Tema (compartido con la app iOS vía perfiles.tema / color_tema) ---
const { $aplicarTema } = useNuxtApp()
const acentos = ['rosa', 'durazno', 'verde', 'celeste', 'lila']
const coloresAcento: Record<string, string> = {
  rosa: '#A94F6D', durazno: '#964E26', verde: '#3E673B', celeste: '#34628C', lila: '#6C4F96',
}

async function guardarTema(campos: Record<string, string>) {
  // Aplicar al instante en la web...
  $aplicarTema(
    campos.tema ?? perfil.value?.tema ?? 'sistema',
    campos.color_tema ?? perfil.value?.color_tema ?? 'rosa',
  )
  // ...y persistir (también lo usa la app iOS).
  try {
    await actualizarPerfil(campos)
  } catch (e: any) {
    avisar(e.message, true)
  }
}

// --- Etiquetas ---
const { data: etiquetas, refresh: refreshEtiquetas } = await useAsyncData('etiquetas-perfil', async () => {
  const { data } = await supabase.from('etiquetas').select('id, nombre').order('nombre')
  return (data ?? []) as { id: string, nombre: string }[]
})
const nuevaEtiqueta = ref('')

async function crearEtiqueta() {
  const nombre = nuevaEtiqueta.value.trim()
  if (!nombre) return
  const { error } = await supabase.from('etiquetas').insert({ nombre, user_id: userID(user.value) })
  if (error) { avisar(error.message, true); return }
  nuevaEtiqueta.value = ''
  await refreshEtiquetas()
  await refreshNuxtData('etiquetas')
}

// Se pregunta antes: borrar una etiqueta la quita de todos los hilos.
const etiquetaABorrar = ref<{ id: string, nombre: string } | null>(null)
const borrandoEtiqueta = ref(false)
const errorEtiqueta = ref<string | null>(null)

async function eliminarEtiqueta() {
  if (!etiquetaABorrar.value) return
  borrandoEtiqueta.value = true
  const { error } = await supabase.from('etiquetas').delete().eq('id', etiquetaABorrar.value.id)
  borrandoEtiqueta.value = false
  if (error) { errorEtiqueta.value = error.message; return }
  etiquetaABorrar.value = null
  await refreshEtiquetas()
  await refreshNuxtData('etiquetas')
}

async function cerrarSesion() {
  await supabase.auth.signOut()
  // Recarga completa: si entra otra persona, no ve el plan ni el valor hora de esta.
  await navigateTo('/login', { external: true })
}
</script>

<template>
  <main>
    <CabeceraApp :titulo="`Hola, ${String(displayName).split(' ')[0]}`" subtitulo="Tu cuenta y la apariencia de la app" angosta personaje="pinguino-azul" />
    <div class="mx-auto max-w-2xl px-4 pb-8 pt-2">

    <p
      v-if="mensaje"
      class="mb-4 rounded-xl px-4 py-2 text-sm"
      :class="esError ? 'bg-poco-bg text-poco-text' : 'bg-verde-bg text-verde-text'"
    >
      {{ mensaje }}
    </p>

    <!-- Cabecera de perfil -->
    <section class="tarjeta p-6 text-center">
      <label class="relative mx-auto block h-20 w-20 cursor-pointer">
        <img
          v-if="perfil?.avatar_url"
          :src="perfil.avatar_url"
          class="h-20 w-20 rounded-full object-cover"
          alt=""
        >
        <span
          v-else
          class="flex h-20 w-20 items-center justify-center rounded-full bg-rosa-pastel text-2xl font-bold text-rosa"
        >
          {{ iniciales }}
        </span>
        <span class="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-rosa text-xs text-sobre">
          <template v-if="subiendoAvatar">…</template><IconoApp v-else n="camara" :z="16" />
        </span>
        <input type="file" accept="image/*" class="hidden" @change="cambiarAvatar">
      </label>

      <!-- Nombre -->
      <div class="mt-4">
        <div v-if="editandoNombre" class="flex items-center justify-center gap-2">
          <input
            v-model="nuevoNombre"
            class="w-48 rounded-xl border border-borde px-3 py-1.5 text-center outline-none focus:border-rosa"
          >
          <button class="p-2 text-verde-text" aria-label="Guardar nombre" @click="guardarNombre"><IconoApp n="listo" /></button>
        </div>
        <button
          v-else
          class="text-lg font-semibold"
          @click="nuevoNombre = displayName; editandoNombre = true"
        >
          {{ displayName }} <IconoApp n="editar" :z="16" class="ml-1 inline text-texto2" />
        </button>
      </div>

      <!-- Username -->
      <div class="mt-1">
        <div v-if="editandoUsername" class="flex items-center justify-center gap-2">
          <input
            v-model="nuevoUsername"
            placeholder="tu_usuario"
            autocapitalize="none"
            class="w-48 rounded-xl border border-borde px-3 py-1.5 text-center outline-none focus:border-rosa"
          >
          <button class="p-2 text-verde-text" aria-label="Guardar usuario" @click="guardarUsername"><IconoApp n="listo" /></button>
        </div>
        <button
          v-else
          class="text-sm"
          :class="perfil?.username ? 'font-medium text-rosa' : 'text-texto2'"
          @click="nuevoUsername = perfil?.username ?? ''; editandoUsername = true"
        >
          {{ perfil?.username ? `@${perfil.username}` : 'Definir usuario' }}
        </button>
      </div>
    </section>

    <!-- Info -->
    <section class="mt-4 divide-y divide-borde tarjeta">
      <div class="flex items-center gap-3 px-4 py-3">
        <IconoApp n="correo" class="text-rosa" />
        <div>
          <p class="text-xs text-texto2">Email</p>
          <p class="text-sm font-medium">{{ user?.email }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 px-4 py-3">
        <IconoApp n="fecha" class="text-rosa" />
        <div>
          <p class="text-xs text-texto2">Miembro desde</p>
          <p class="text-sm font-medium">
            {{ perfil?.created_at ? new Date(perfil.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '—' }}
          </p>
        </div>
      </div>
    </section>

    <!-- LanaCoins -->
    <NuxtLink
      to="/lanacoins"
      class="mt-4 flex items-center gap-3 tarjeta p-4 transition hover:border-rosa"
    >
      <LanaCoin :size="26" />
      <div class="min-w-0 flex-1">
        <p class="font-bold text-texto">LanaCoins</p>
        <p v-if="(lanaSaldo ?? 0) >= 150" class="text-xs font-semibold text-verde-text">¡Puedes canjear 7 días!</p>
        <p v-else class="text-xs text-texto2">Gana y canjea por días de acceso</p>
      </div>
      <span class="flex shrink-0 items-center gap-1 font-bold text-rosa"><LanaCoin :size="18" /> {{ lanaSaldo ?? '…' }}</span>
      <IconoApp n="sigue" :z="18" class="text-texto2" />
    </NuxtLink>

    <!-- Seguridad -->
    <section class="mt-4 tarjeta p-4">
      <h2 class="mb-3 font-bold">Seguridad</h2>

      <!-- Cambiar correo -->
      <div class="border-b border-borde pb-4">
        <div v-if="!editandoEmail" class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-medium">Correo</p>
            <p class="truncate text-xs text-texto2">{{ user?.email }}</p>
          </div>
          <button
            class="shrink-0 rounded-xl border border-borde bg-blanco px-4 py-2.5 text-sm font-bold text-rosa"
            @click="nuevoEmail = ''; editandoEmail = true"
          >
            Cambiar
          </button>
        </div>
        <div v-else>
          <label class="block text-sm text-texto2">
            Nuevo correo
            <input
              v-model="nuevoEmail"
              type="email" autocapitalize="none" placeholder="tucorreo@ejemplo.com"
              class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2 outline-none focus:border-rosa"
            >
          </label>
          <div class="mt-3 flex gap-2">
            <button class="flex-1 rounded-xl border border-borde bg-blanco py-2 text-sm" @click="editandoEmail = false">
              Cancelar
            </button>
            <button
              :disabled="guardandoEmail"
              class="flex-1 rounded-xl bg-rosa py-2 text-sm font-semibold text-sobre disabled:opacity-40"
              @click="cambiarEmail"
            >
              {{ guardandoEmail ? 'Enviando…' : 'Guardar' }}
            </button>
          </div>
          <p class="mt-2 text-xs text-texto2">Te enviaremos un correo para confirmar el cambio.</p>
        </div>
      </div>

      <!-- Cambiar contraseña -->
      <div class="pt-4">
        <div v-if="!editandoPassword" class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-medium">Contraseña</p>
            <p class="text-xs text-texto2">••••••••</p>
          </div>
          <button
            class="shrink-0 rounded-xl border border-borde bg-blanco px-4 py-2.5 text-sm font-bold text-rosa"
            @click="nuevaPassword = ''; confirmarPassword = ''; editandoPassword = true"
          >
            Cambiar
          </button>
        </div>
        <div v-else>
          <label class="block text-sm text-texto2">
            Nueva contraseña
            <input
              v-model="nuevaPassword"
              type="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres"
              class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2 outline-none focus:border-rosa"
            >
          </label>
          <label class="mt-2 block text-sm text-texto2">
            Confirmar contraseña
            <input
              v-model="confirmarPassword"
              type="password" autocomplete="new-password"
              class="mt-1 w-full rounded-xl border border-borde bg-blanco px-3 py-2 outline-none focus:border-rosa"
            >
          </label>
          <div class="mt-3 flex gap-2">
            <button class="flex-1 rounded-xl border border-borde bg-blanco py-2 text-sm" @click="editandoPassword = false">
              Cancelar
            </button>
            <button
              :disabled="guardandoPassword"
              class="flex-1 rounded-xl bg-rosa py-2 text-sm font-semibold text-sobre disabled:opacity-40"
              @click="cambiarPassword"
            >
              {{ guardandoPassword ? 'Guardando…' : 'Guardar' }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Apariencia -->
    <section class="mt-4 tarjeta p-4">
      <h2 class="mb-3 font-bold">Apariencia</h2>

      <div class="mb-4 flex gap-2">
        <button
          v-for="m in ['claro', 'oscuro', 'sistema']" :key="m"
          class="flex-1 rounded-xl border py-2 text-sm font-medium capitalize"
          :class="perfil?.tema === m ? 'border-rosa bg-rosa-pastel text-rosa' : 'border-borde text-texto2'"
          @click="guardarTema({ tema: m })"
        >
          {{ m }}
        </button>
      </div>

      <p class="mb-2 text-xs text-texto2">Color del tema</p>
      <div class="flex gap-3">
        <button
          v-for="a in acentos" :key="a"
          class="flex h-11 w-11 items-center justify-center rounded-full text-white" :aria-label="`Color ${a}`" :aria-pressed="(perfil?.color_tema ?? 'rosa') === a"
          :style="{ backgroundColor: coloresAcento[a] }"
          @click="guardarTema({ color_tema: a })"
        >
          <IconoApp v-if="(perfil?.color_tema ?? 'rosa') === a" n="listo" />
        </button>
      </div>
    </section>

    <!-- Valor hora -->
    <section class="mt-4 tarjeta p-4">
      <h2 class="mb-1 font-bold">Valor de tu hora</h2>
      <p class="mb-3 text-xs text-texto2">
        Se usa para calcular la mano de obra de tus proyectos.
      </p>

      <!-- Edición -->
      <div v-if="editandoValorHora" class="flex items-center gap-2">
        <span class="text-texto2">$</span>
        <input
          v-model.number="valorHora"
          type="number" min="0" step="any" placeholder="0"
          class="min-w-0 flex-1 rounded-xl border border-borde bg-blanco px-3 py-2 outline-none focus:border-rosa"
          @keydown.enter="guardarValorHora"
        >
        <button
          class="shrink-0 rounded-xl bg-rosa px-4 py-2 text-sm font-semibold text-sobre"
          @click="guardarValorHora"
        >
          Guardar
        </button>
      </div>

      <!-- Solo lectura -->
      <div v-else class="flex items-center justify-between gap-3">
        <p class="text-lg font-semibold">
          <template v-if="perfil?.valor_hora">
            {{ dinero(perfil.valor_hora) }}
            <span class="text-sm font-normal text-texto2">/ hora</span>
          </template>
          <span v-else class="text-base font-normal text-texto2">Sin definir</span>
        </p>
        <button
          class="shrink-0 rounded-xl border border-borde bg-blanco px-4 py-2.5 text-sm font-bold text-rosa"
          @click="editarValorHora"
        >
          Editar
        </button>
      </div>
    </section>

    <!-- Etiquetas -->
    <section class="mt-4 tarjeta p-4">
      <h2 class="mb-3 font-bold">Etiquetas</h2>

      <div class="mb-3 flex gap-2">
        <input
          v-model="nuevaEtiqueta"
          placeholder="Nueva etiqueta"
          class="flex-1 rounded-xl border border-borde bg-blanco px-3 py-2 text-sm outline-none focus:border-rosa"
          @keydown.enter="crearEtiqueta"
        >
        <button class="rounded-xl bg-rosa px-4 font-bold text-sobre" @click="crearEtiqueta">+</button>
      </div>

      <p v-if="!etiquetas?.length" class="text-sm text-texto2">Sin etiquetas</p>
      <div v-else class="flex flex-wrap gap-2">
        <span
          v-for="tag in etiquetas" :key="tag.id"
          class="flex items-center gap-2 rounded-xl border border-borde bg-blanco px-3 py-1 text-sm"
        >
          {{ tag.nombre }}
          <button class="-mr-1 p-1 text-texto2" :aria-label="`Eliminar la etiqueta ${tag.nombre}`" @click="errorEtiqueta = null; etiquetaABorrar = tag"><IconoApp n="cerrar" :z="15" /></button>
        </span>
      </div>
    </section>

    <!-- Mi plan -->
    <NuxtLink
      to="/plan"
      class="mt-4 flex items-center gap-3 tarjeta p-4 transition hover:border-rosa"
    >
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rosa-pastel text-rosa">
        <IconoApp n="plan" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-semibold">Mi plan</span>
        <span class="block text-xs text-texto2">
          Suscripción, pagos y facturación
        </span>
      </span>
      <IconoApp n="sigue" :z="18" class="text-texto2" />
    </NuxtLink>

    <!-- Ver tutorial de nuevo -->
    <button
      class="mt-3 flex w-full items-center gap-3 tarjeta bg-blanco p-4 text-left transition hover:border-rosa"
      @click="navigateTo('/inicio?tour=1')"
    >
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rosa-pastel text-rosa">
        <IconoApp n="recorrido" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-semibold">Ver el tutorial</span>
        <span class="block text-xs text-texto2">Repite el recorrido guiado de la app</span>
      </span>
      <IconoApp n="sigue" :z="18" class="text-texto2" />
    </button>

    <!-- Ayuda -->
    <NuxtLink
      to="/ayuda"
      class="mt-3 flex items-center gap-3 tarjeta p-4 transition hover:border-rosa"
    >
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rosa-pastel text-rosa">
        <IconoApp n="ayuda" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-semibold">Ayuda y tutoriales</span>
        <span class="block text-xs text-texto2">
          Cómo usar la app, preguntas frecuentes y soporte
        </span>
      </span>
      <IconoApp n="sigue" :z="18" class="text-texto2" />
    </NuxtLink>

    <button
      class="mt-6 w-full rounded-2xl bg-poco-bg py-3 font-semibold text-poco-text"
      @click="cerrarSesion"
    >
      Cerrar sesión
    </button>

    <!-- Legales -->
    <div class="mt-8 text-center text-xs text-texto2">
      <div class="flex flex-wrap justify-center gap-x-3 gap-y-1">
        <NuxtLink to="/terminos" class="underline-offset-2 hover:text-rosa hover:underline">
          Términos y Condiciones
        </NuxtLink>
        <span class="text-borde">·</span>
        <NuxtLink to="/privacidad" class="underline-offset-2 hover:text-rosa hover:underline">
          Privacidad
        </NuxtLink>
        <span class="text-borde">·</span>
        <NuxtLink to="/reembolsos" class="underline-offset-2 hover:text-rosa hover:underline">
          Reembolsos
        </NuxtLink>
      </div>
      <p class="mt-3 text-texto2">NuditosCol web v1.0 · © 2026 NuditosCol</p>
    </div>
    </div>

    <ConfirmModal
      :abierto="!!etiquetaABorrar"
      :titulo="`¿Eliminar «${etiquetaABorrar?.nombre}»?`"
      mensaje="Se quitará de todos los hilos que la tienen. Los hilos no se borran."
      :procesando="borrandoEtiqueta"
      :error="errorEtiqueta"
      @confirmar="eliminarEtiqueta"
      @cancelar="etiquetaABorrar = null"
    />
  </main>
</template>
