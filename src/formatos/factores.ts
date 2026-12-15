// Factores de empresa: un solo valor para toda la empresa (Configuración › Factores de empresa, ajustes.factores).
// Costo laboral = (fijo + variable) × lab. Equipos = eq US$ por persona activa al mes (celular, equipos, licencias).
import { useEffect, useState } from 'react'
import { sb } from '../lib/supabase'

export type Factores = { lab: number; eq: number }
export const FACTORES_DEFECTO: Factores = { lab: 0.4, eq: 55 }
export const FACTORES: Factores = { ...FACTORES_DEFECTO }

/** A dónde va el costo de un puesto (estructura v2, 15/12/2026): al margen de contribución del negocio o a los gastos generales. */
export const NIVELES = [
  ['mc', 'Negocio · MC'],
  ['gg', 'Gasto general'],
] as const
export type NivelPuesto = (typeof NIVELES)[number][0]
/** Los puestos guardados con los niveles anteriores de la cascada ('1', '2a', '2b', '3' → MC; '4' → gasto general). */
export const nivelV2 = (v: string | undefined, defecto: NivelPuesto): NivelPuesto => v === 'mc' || v === 'gg' ? v : v === '4' ? 'gg' : v ? 'mc' : defecto

let version = 0
const oyentes = new Set<(v: number) => void>()
let carga: Promise<Factores> | null = null

function fijar(f: Partial<Factores> | null | undefined) {
  const lab = Number(f?.lab), eq = Number(f?.eq)
  FACTORES.lab = isFinite(lab) && f?.lab != null ? lab : FACTORES_DEFECTO.lab
  FACTORES.eq = isFinite(eq) && f?.eq != null ? eq : FACTORES_DEFECTO.eq
  version++
  oyentes.forEach((o) => o(version))
}

/** Lee los factores de la base una vez por sesión (si no hay fila, quedan los de defecto). */
export function cargarFactores(forzar = false): Promise<Factores> {
  if (!carga || forzar) {
    carga = Promise.resolve(sb().from('ajustes').select('valor').eq('clave', 'factores').maybeSingle())
      .then(({ data }) => { fijar(data?.valor as Partial<Factores> | null); return { ...FACTORES } })
      .catch(() => { fijar(null); return { ...FACTORES } })
  }
  return carga
}

/** Guarda los factores (solo administración: la política de ajustes lo exige). */
export async function guardarFactores(f: Factores): Promise<string | null> {
  const { error } = await sb().from('ajustes').upsert({ clave: 'factores', valor: f })
  if (error) return error.message
  fijar(f)
  carga = Promise.resolve({ ...FACTORES })
  return null
}

/** Versión de los factores: cambia cuando se cargan o se modifican, para recalcular. */
export function useFactores(): number {
  const [v, setV] = useState(version)
  useEffect(() => {
    oyentes.add(setV)
    void cargarFactores()
    return () => { oyentes.delete(setV) }
  }, [])
  return v
}

// Claves de supuestos de las hojas que ahora toman el factor de empresa.
const CLAVES: Record<string, () => number> = {
  factorLab: () => FACTORES.lab, // FU-001
  lab: () => FACTORES.lab, // FU-001-A, FU-001-B, FU-001 sede, FU-004-S, FU-003
  equipoHC: () => -FACTORES.eq, // FU-001, FU-004-S (negativo)
  equipo: () => -FACTORES.eq, // FU-001-B (negativo)
  eq: () => FACTORES.eq, // FU-003 (positivo)
}
/** Valor de empresa de un supuesto, o undefined si el supuesto es propio de la hoja. */
export function valorEmpresa(k: string): number | undefined { return CLAVES[k]?.() }

/** Copia de los supuestos de una hoja con los factores de empresa en lugar de los propios. */
export function conFactores<T extends Record<string, unknown> | undefined>(P: T): T {
  if (!P) return P
  const o: Record<string, unknown> = { ...P }
  for (const k in CLAVES) if (k in o) o[k] = CLAVES[k]()
  return o as T
}
