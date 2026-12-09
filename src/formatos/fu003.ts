// FU-003 · Estructura de la empresa: áreas de backoffice (personal + agrupaciones libres), conceptos de empresa y el
// paso de RO a RON y al resultado del ejercicio. Montos en US$; los gastos se guardan en positivo y siempre restan.
import { costoPlan } from './personal.js'
import type { Col, Datos, Fila, Puesto } from './registro'

/** s: sede a la que pertenece el gasto ('' o ausente = General, toda la empresa) */
export interface Concepto { id: string; n: string; s?: string }
export interface Grupo { id: string; n: string; c: Concepto[] }
export type Serie13 = number[] // 12 meses + año

export const PARTICIPACION = 0.08
export const RENTA = 0.295

export const ejemplo003 = (hoja: string): Datos => hoja === 'conceptos'
  ? { P: {}, M: {}, G: [{ id: 'inv', n: 'Inversiones de empresa (por proyecto)', c: [] }] }
  : hoja === 'area' ? { P: { tc: 3.4, lab: 0.4, eq: 0 }, M: {}, T: [], G: [] } : { P: {}, M: {} }

const gasto = (v: unknown) => -Math.abs(Number(v) || 0)

/** Filas de una hoja de área o de conceptos de empresa (las agrupaciones salen de los datos). */
export function filas003(hoja: string, d?: Datos): Fila[] {
  const G = (d?.G ?? []) as Grupo[]
  const R: Fila[] = []
  if (hoja === 'area') {
    R.push(['', 'Personal · de la tabla de personal (arriba)', 'sec'],
      ['hc', 'Headcount', 'c', undefined, null, { int: 1, ind: 1, src: 'Tabla de personal' }],
      ['pfijo', 'Fijos', 'c', undefined, null, { ind: 1 }],
      ['pvari', 'Variables', 'c', undefined, null, { ind: 1 }],
      ['plab', 'Carga laboral', 'c', undefined, { k: 'lab', f: 'pct', e: 1, note: 'Sobre fijo + variable' }, { ind: 1 }],
      ['peq', 'Equipos por trabajador', 'c', undefined, { k: 'eq', f: 'num', e: 1, note: 'US$ al mes por persona activa (laptop, celular, licencias…)' }, { ind: 1 }],
      ['pers', 'Total personal', 's', undefined, null, { cls: 'gop' }])
  } else if (hoja === 'conceptos') {
    R.push(['', 'Conceptos de empresa', 'sec'],
      ['prov', 'Provisión por desvalorización de existencias', 'in', undefined, null, { m: 'prov', ind: 1, note: 'Monto del mes en US$; siempre resta' }],
      ['tcx', 'Exposición al tipo de cambio', 'c', undefined, null, { ind: 1, note: 'Solo aplica en la vista en soles; en US$ va en cero' }],
      ['cfix', 'Total conceptos de empresa', 's', undefined, null, { cls: 'gop' }])
  }
  G.forEach((g) => {
    R.push(['', g.n || 'Agrupación', 'sec'])
    if (!g.c.length) R.push(['g_' + g.id, 'Sin conceptos todavía: usa «Agregar concepto»', 'c', undefined, null, { ind: 1 }])
    g.c.forEach((c) => R.push([c.id, c.n || 'Concepto', 'in', undefined, null, { m: c.id, ind: 1 }]))
    R.push(['g_' + g.id, 'Total ' + (g.n || 'agrupación'), 's', undefined, null, { cls: 'gop' }])
  })
  R.push(['total', hoja === 'area' ? 'Total del área' : 'Total conceptos e inversiones', 's', undefined, null, { cls: 'mc' }])
  return R
}

/** Columnas [12 meses, año, histórico] de una hoja de área o de conceptos de empresa. */
export function calcular003(hoja: string, d: Datos): Col[] {
  const G = (d.G ?? []) as Grupo[]
  const cols: Col[] = Array.from({ length: 12 }, () => ({}))
  if (hoja === 'area') {
    const T = (d.T ?? []) as Puesto[]
    const pc = costoPlan(T, { lab: d.P.lab ?? 0.4, tc: d.P.tc ?? 3.4 }) as { fijo: number[]; vari: number[]; lab: number[] }
    for (let i = 0; i < 12; i++) {
      const hc = T.filter((f) => i >= (f.desde || 1) - 1 && i <= (f.hasta || 12) - 1).length
      const c = cols[i]
      c.hc = hc; c.pfijo = pc.fijo[i]; c.pvari = pc.vari[i]; c.plab = pc.lab[i]; c.peq = -hc * (Number(d.P.eq) || 0)
      c.pers = c.pfijo + c.pvari + c.plab + c.peq
      c.total = c.pers
    }
  } else if (hoja === 'conceptos') {
    for (let i = 0; i < 12; i++) {
      const c = cols[i]
      c.prov = gasto(d.M.prov?.[i]); c.tcx = 0; c.cfix = c.prov + c.tcx; c.total = c.cfix
    }
  }
  for (let i = 0; i < 12; i++) {
    const c = cols[i]; c.total ??= 0
    G.forEach((g) => {
      let s = 0
      g.c.forEach((k) => { const v = gasto(d.M[k.id]?.[i]); c[k.id] = v; s += v })
      c['g_' + g.id] = s; c.total += s
    })
  }
  const yr: Col = {}
  for (const k in cols[0]) yr[k] = cols.reduce((a, r) => a + (r[k] || 0), 0)
  if ('hc' in yr) yr.hc = yr.hc / 12
  const hist: Col = Object.fromEntries(Object.keys(yr).map((k) => [k, 0]))
  return [...cols, yr, hist]
}

export interface Estructura {
  /** FU-003 ya tiene montos cargados */
  hay: boolean
  areas: { id: string; total: Serie13 }[]
  conceptos: Col[] | null
  /** gastos de las áreas + conceptos de empresa (negativo), 12 meses + año */
  total: Serie13
}
const serie = (cols: Col[], k: string): Serie13 => cols.slice(0, 13).map((c) => Number(c[k]) || 0)

/** Suma las hojas de FU-003 guardadas: cada área y los conceptos de empresa. */
export function estructura(hojas: { hoja: string; alcance: string; datos: Partial<Datos> | null }[]): Estructura {
  const comp = (h: string, g: Partial<Datos> | null) => { const b = ejemplo003(h); return calcular003(h, { ...b, ...(g ?? {}), P: { ...b.P, ...(g?.P ?? {}) }, M: { ...(g?.M ?? {}) } }) }
  const areas = hojas.filter((x) => x.hoja === 'area').map((x) => ({ id: x.alcance, total: serie(comp('area', x.datos), 'total') }))
  const hc = hojas.find((x) => x.hoja === 'conceptos')
  const conceptos = hc ? comp('conceptos', hc.datos) : null
  const total = Array.from({ length: 13 }, (_, i) => areas.reduce((a, x) => a + x.total[i], 0) + (conceptos ? Number(conceptos[i].total) || 0 : 0))
  // hay estructura cuando algo de FU-003 tiene montos (una hoja guardada en cero no cuenta)
  return { hay: Math.abs(total[12]) > 0.5, areas, conceptos, total }
}

/** Participación de trabajadores (8 %) y luego impuesto a la renta (29.5 % del saldo), sobre el RON del año.
 *  Si el RON del año es negativo no hay ni participación ni impuesto. Mes a mes se reparte en proporción. */
export function impuestos(ron: Serie13): { part: Serie13; ir: Serie13; rej: Serie13 } {
  const pos = (ron[12] || 0) > 0
  const part = ron.map((v) => (pos ? -PARTICIPACION * v : 0))
  const ir = ron.map((v, i) => (pos ? -RENTA * (v + part[i]) : 0))
  return { part, ir, rej: ron.map((v, i) => v + part[i] + ir[i]) }
}

export const vacio13 = (): Serie13 => Array(13).fill(0)

/** Distribución del año por sede (clave '' = General): personal por la sede de cada puesto, conceptos por su sede. */
export function porSede003(hoja: string, d: Datos): Record<string, number> {
  const out: Record<string, number> = {}
  const suma = (k: string, v: number) => { out[k] = (out[k] ?? 0) + v }
  if (hoja === 'area') {
    const T = (d.T ?? []) as Puesto[]
    const pc = costoPlan(T, { lab: d.P.lab ?? 0.4, tc: d.P.tc ?? 3.4 }) as { filas: { tot: number[] }[] }
    T.forEach((f, i) => {
      const meses = Math.max(0, Math.min(12, f.hasta || 12) - (f.desde || 1) + 1)
      suma(f.sedeA ?? '', (pc.filas[i]?.tot ?? []).reduce((a, x) => a + x, 0) - meses * (Number(d.P.eq) || 0))
    })
  }
  if (hoja === 'conceptos') suma('', Array.from({ length: 12 }, (_, i) => gasto(d.M.prov?.[i])).reduce((a, x) => a + x, 0))
  ;((d.G ?? []) as Grupo[]).forEach((g) => g.c.forEach((c) => suma(c.s ?? '', Array.from({ length: 12 }, (_, i) => gasto(d.M[c.id]?.[i])).reduce((a, x) => a + x, 0))))
  return out
}
