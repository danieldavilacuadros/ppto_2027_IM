import { sb } from '../lib/supabase'
import type { HojaBD } from './motor'
import { cargarFactores } from '../formatos/factores'

export const ANIO = 2027

export interface DatosResumen { hojas: HojaBD[]; hist: Map<string, { cuenta: string; monto: number }[]>; meses: number }

/** Lee todo lo que necesita el motor del Resumen: las hojas del año, los gastos de sede del histórico 2026 y los meses de histórico. */
export async function cargarDatosResumen(): Promise<DatosResumen> {
  const [{ data: hs, error: e1 }, { data: aj }] = await Promise.all([
    sb().from('hojas').select('formato, hoja, sede, alcance, datos').eq('anio', ANIO).range(0, 4999),
    sb().from('ajustes').select('valor').eq('clave', 'historico_2026').maybeSingle(),
    cargarFactores(), // costo laboral y equipos por persona: factores de empresa
  ])
  if (e1) throw new Error(e1.message)
  // cuentas de gastos de sede del histórico 2026 (para precargar los consolidados que aún no se guardan)
  const hist = new Map<string, { cuenta: string; monto: number }[]>()
  for (let i = 0; ; i += 1000) {
    const { data: hp } = await sb().from('historico').select('sede, cuenta, monto').match({ formato: 'FU-001', anio: 2026 }).like('cuenta', 'SEDE:%').range(i, i + 999)
    if (!hp?.length) break
    hp.forEach((r) => { const k = r.sede as string; if (!hist.has(k)) hist.set(k, []); hist.get(k)!.push({ cuenta: r.cuenta as string, monto: Number(r.monto) }) })
    if (hp.length < 1000) break
  }
  return { hojas: (hs ?? []) as HojaBD[], hist, meses: ((aj?.valor ?? {}) as { meses?: number }).meses || 8 }
}
