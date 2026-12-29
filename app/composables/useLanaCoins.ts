// LanaCoins: saldo, misiones, referidos y canje por días.
export function useLanaCoins() {
  const supabase = useSupabaseClient()

  const saldo = ref(0)
  const misiones = ref<any[]>([])
  const reclamadas = ref<Set<string>>(new Set())
  const cumplidas = ref<Set<string>>(new Set())
  const movimientos = ref<any[]>([])
  const codigo = ref('')
  const cargando = ref(true)

  async function cargar(silencioso = false) {
    if (!silencioso) cargando.value = true
    try {
      const [s, ms, movs, cmp] = await Promise.all([
        supabase.rpc('lanacoins_saldo'),
        supabase.from('misiones').select('clave, titulo, descripcion, recompensa, orden').order('orden'),
        supabase.from('lanacoins_movimientos')
          .select('id, cantidad, motivo, referencia, creado_en')
          .order('creado_en', { ascending: false })
          .limit(50),
        supabase.rpc('misiones_cumplidas'),
      ])
      saldo.value = (s.data as number) ?? 0
      misiones.value = ms.data ?? []
      movimientos.value = movs.data ?? []
      reclamadas.value = new Set((movs.data ?? []).filter((m: any) => m.motivo === 'mision').map((m: any) => m.referencia))
      cumplidas.value = new Set((cmp.data as string[]) ?? [])
    } finally {
      if (!silencioso) cargando.value = false
    }
  }

  async function cargarCodigo() {
    const { data } = await supabase.rpc('mi_codigo_referido')
    codigo.value = (data as string) ?? ''
    return codigo.value
  }

  async function reclamar(clave: string) {
    const { data, error } = await supabase.rpc('reclamar_mision', { p_clave: clave })
    if (error) return { ok: false, error: error.message }
    const r = data as any
    if (r?.ok) { reclamadas.value = new Set([...reclamadas.value, clave]); saldo.value = r.saldo }
    return r
  }

  async function canjear(dias: number) {
    const { data, error } = await supabase.rpc('canjear_lanacoins', { p_dias: dias })
    if (error) return { ok: false, error: error.message }
    const r = data as any
    if (r?.ok) saldo.value = r.saldo
    return r
  }

  async function registrar(cod: string) {
    const { data, error } = await supabase.rpc('registrar_referido', { p_codigo: cod })
    if (error) return { ok: false, error: error.message }
    const r = data as any
    if (r?.ok) saldo.value = r.saldo
    return r
  }

  return { saldo, misiones, reclamadas, cumplidas, movimientos, codigo, cargando, cargar, cargarCodigo, reclamar, canjear, registrar }
}
