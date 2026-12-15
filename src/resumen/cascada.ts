// Estructura de resultados (acordada con Daniel el 15/12/2026, «versión 2»):
//  Volumen → Facturación → MB final (MB 3) → (−) gastos del negocio = Margen de contribución (MC)
//  → (−) gastos generales (FU-003) = RON → (−) participación 8 % e IR 29.5 % (solo empresa) = Resultado del ejercicio.
// El MC lleva TODOS los gastos que no son gastos generales: directos, de la línea en la sede, la sede integral (alquiler,
// depreciación…), los gastos nacionales del negocio, provisiones y el área de marketing. Los gastos generales se reparten
// por facturación a todas las operaciones de la empresa, mes a mes.
// El área de marketing (marketing general) se reparte por facturación solo entre Unidades, IF&E y Posventa.
import type { Base, Pieza, Serie } from './motor'
import { impuestos } from '../formatos/fu003'

export const NOM_NEG: Record<string, string> = { unidades: 'Unidades', ife: 'IF&E', posv: 'Posventa', semi: 'Seminuevos', lub: 'Lubricantes', corp: 'Canal Corporativo', mkt: 'Marketing · área' }
const ORDEN_NEG = ['unidades', 'ife', 'posv', 'semi', 'lub', 'corp']
const SUB: Record<string, string> = { rep: 'Repuestos', taller: 'Taller', pyp: 'PyP', veh: 'Vehículos', ife: 'IF&E' }
const Z = (): Serie => Array(13).fill(0)
const sum = (...ss: (Serie | undefined)[]): Serie => { const r = Z(); ss.forEach((s) => s && s.forEach((v, i) => { r[i] += Number(v) || 0 })); return r }
const resta = (a: Serie, b: Serie): Serie => a.map((v, i) => (Number(v) || 0) - (Number(b[i]) || 0))

/** Fila de una vista: valores de 12 meses + año. tipo marca el estilo. */
export interface FilaC { id: string; nombre: string; v: Serie; tipo: 'op' | 'gasto' | 'sub' | 'total' | 'sec'; fact?: Serie }
/** Una operación (marca, subnegocio, negocio) con su MC y su parte de los gastos generales. */
export interface Tradicional { id: string; sede: string; /** sede real de la hoja (null en las nacionales) */ sedeHoja: string | null; negocio: string; sub?: string; marca: string | null; nombre: string; vol: Serie; mb: Serie; fact: Serie
  split?: Pieza['ifeSplit']; gastos: Serie; mc: Serie; gg: Serie; ron: Serie }
export interface Cascada {
  porSede: FilaC[]; porNegocio: FilaC[]; tradicional: Tradicional[]
  niveles: { mb: Serie; gastos: Serie; mc: Serie; gg: Serie; ron: Serie; part: Serie; ir: Serie; rej: Serie }
  /** RON de cada vista (deben ser iguales) */
  cuadre: { sede: number; negocio: number; tradicional: number }
  hayEst: boolean
}

/** Sede de la pieza: Seminuevos, Canal Corporativo y Lubricantes son sedes propias. */
export function sedeCascada(p: Pieza): string {
  if (p.negocio === 'semi') return 'SEMINUEVOS'
  if (p.negocio === 'corp') return 'CANAL CORPORATIVO'
  if (p.negocio === 'lub') return p.sede ? `LUBRICANTES ${p.sede}` : 'LUBRICANTES'
  return p.sede ?? 'NACIONAL'
}
/** Piezas que no reciben el área de marketing (marketing general): Canal Corporativo (vehículos), Seminuevos y Lubricantes. */
const sinMkt = (p: Pieza) => (p.negocio === 'corp' && p.sub !== 'ife') || p.negocio === 'semi' || p.negocio === 'lub'
const titulo = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

export function calcularCascada(b: Base): Cascada {
  const ops = b.piezas.filter((p) => p.negocio !== 'mkt')
  const area = sum(...b.piezas.filter((p) => p.negocio === 'mkt').map((p) => p.c3))
  const gg = b.est.hay ? b.est.total : Z()
  const factT = sum(...ops.map((p) => p.fact)), factM = sum(...ops.filter((p) => !sinMkt(p)).map((p) => p.fact))
  const porFact = (total: Serie, f: Serie | undefined, base: Serie): Serie => { const r = Z(); for (let i = 0; i < 12; i++) { r[i] = base[i] ? total[i] * (Number(f?.[i]) || 0) / base[i] : 0; r[12] += r[i] } return r }
  // si un mes no tiene facturación, ese monto no se puede repartir: va a la primera operación que sí lo recibe
  const resto = (total: Serie, base: Serie) => { let x = 0; for (let i = 0; i < 12; i++) if (!base[i]) x += total[i]; return x }

  const tradicional: Tradicional[] = ops.map((p, k) => {
    const mc = sum(p.c1, p.c2a, p.c2b, p.c3, sinMkt(p) ? undefined : porFact(area, p.fact, factM))
    const g = porFact(gg, p.fact, factT), mb = p.mb ?? Z()
    const nombre = [titulo(sedeCascada(p)), NOM_NEG[p.negocio], p.marca, p.sub ? SUB[p.sub] ?? p.sub : null].filter(Boolean).join(' · ')
    return { id: 't' + k, sede: sedeCascada(p), sedeHoja: p.sede, negocio: p.negocio, sub: p.sub, marca: p.marca, nombre, vol: p.vol ?? Z(), mb, fact: p.fact ?? Z(), split: p.ifeSplit,
      gastos: resta(mc, mb), mc, gg: g, ron: sum(mc, g) }
  })
  const listaS = [...new Set(ops.map(sedeCascada))]
  const ordenS = (s: string) => { const i = b.sedes.indexOf(s); return i < 0 ? 50 + listaS.indexOf(s) : i }
  tradicional.sort((a, c) => ordenS(a.sede) - ordenS(c.sede) || ORDEN_NEG.indexOf(a.negocio) - ORDEN_NEG.indexOf(c.negocio) || a.nombre.localeCompare(c.nombre, 'es'))
  const sueltoM = resto(area, factM), sueltoG = resto(gg, factT)
  if (Math.abs(sueltoM) > 0.5) { const t = tradicional.find((x) => ['unidades', 'ife', 'posv'].includes(x.negocio)) ?? tradicional[0]; if (t) { t.mc[12] += sueltoM; t.gastos[12] += sueltoM; t.ron[12] += sueltoM } }
  if (Math.abs(sueltoG) > 0.5 && tradicional[0]) { tradicional[0].gg[12] += sueltoG; tradicional[0].ron[12] += sueltoG }

  const T = (ts: Tradicional[], k: 'fact' | 'mb' | 'gastos' | 'mc' | 'gg' | 'ron') => sum(...ts.map((t) => t[k]))
  const mb = T(tradicional, 'mb'), mcE = T(tradicional, 'mc'), ggE = T(tradicional, 'gg'), ron = T(tradicional, 'ron')
  const imp = impuestos(ron)
  const negs = ORDEN_NEG.filter((n) => tradicional.some((t) => t.negocio === n))
  const pie = (pre: string): FilaC[] => [
    { id: pre + 'mc', nombre: 'Margen de contribución · todos los negocios', v: mcE, tipo: 'total', fact: T(tradicional, 'fact') },
    { id: pre + 'gg', nombre: '(−) Gastos generales (FU-003)', v: ggE, tipo: 'gasto' },
    { id: pre + 'ron', nombre: 'RON · resultado operativo neto', v: ron, tipo: 'total' },
    { id: pre + 'part', nombre: '(−) Participación de trabajadores · 8 %', v: imp.part, tipo: 'gasto' },
    { id: pre + 'ir', nombre: '(−) Impuesto a la renta · 29.5 %', v: imp.ir, tipo: 'gasto' },
    { id: pre + 'rej', nombre: 'Resultado del ejercicio', v: imp.rej, tipo: 'total' }]

  // ── Por sede: cada sede suma el MC de sus negocios; abajo los gastos generales
  const porSede: FilaC[] = []
  let cuS = 0
  for (const s of [...new Set(tradicional.map((t) => t.sede))]) {
    const ts = tradicional.filter((t) => t.sede === s)
    porSede.push({ id: 's|' + s, nombre: titulo(s), v: Z(), tipo: 'sec' })
    for (const n of negs) { const tn = ts.filter((t) => t.negocio === n); if (tn.length) porSede.push({ id: `s|${s}|${n}`, nombre: `${NOM_NEG[n]} · MC`, v: T(tn, 'mc'), tipo: 'op', fact: T(tn, 'fact') }) }
    const mcS = T(ts, 'mc'); cuS += mcS[12]
    porSede.push({ id: `s|${s}|mc`, nombre: `MC de la sede ${titulo(s)}`, v: mcS, tipo: 'sub', fact: T(ts, 'fact') })
  }
  cuS += ggE[12]
  porSede.push(...pie('s|'))

  // ── Por negocio: cada negocio suma su MC en cada sede
  const porNegocio: FilaC[] = []
  let cuN = 0
  for (const n of negs) {
    const tn = tradicional.filter((t) => t.negocio === n)
    porNegocio.push({ id: 'n|' + n, nombre: NOM_NEG[n], v: Z(), tipo: 'sec' })
    for (const s of [...new Set(tn.map((t) => t.sede))]) { const ts = tn.filter((t) => t.sede === s); porNegocio.push({ id: `n|${n}|${s}`, nombre: `${titulo(s)} · MC`, v: T(ts, 'mc'), tipo: 'op', fact: T(ts, 'fact') }) }
    const mcN = T(tn, 'mc'); cuN += mcN[12]
    porNegocio.push({ id: `n|${n}|mc`, nombre: `MC ${NOM_NEG[n]}`, v: mcN, tipo: 'sub', fact: T(tn, 'fact') })
  }
  cuN += ggE[12]
  porNegocio.push(...pie('n|'))

  return {
    porSede, porNegocio, tradicional,
    niveles: { mb, gastos: resta(mcE, mb), mc: mcE, gg: ggE, ron, part: imp.part, ir: imp.ir, rej: imp.rej },
    cuadre: { sede: cuS, negocio: cuN, tradicional: tradicional.reduce((a, t) => a + t.ron[12], 0) },
    hayEst: b.est.hay,
  }
}

/** Cuadro por negocio: volumen, facturación, MB final, MC, gastos generales (por facturación), RON y resultado del
 *  ejercicio. La participación y el IR son de la empresa: por negocio se muestran a la tasa efectiva de la empresa
 *  (resultado ÷ RON), solo como referencia. El IF&E del Canal Corporativo va en la columna IF&E. */
export interface CuadroNeg { id: string; nombre: string; vol: number; fact: number; mb: number; mc: number; gg: number; ron: number; rej: number }
export function cuadroNegocios(c: Cascada): { filas: CuadroNeg[]; global: CuadroNeg; tasa: number } {
  const t = c.tradicional
  const tasa = c.niveles.ron[12] ? c.niveles.rej[12] / c.niveles.ron[12] : 0
  const fila = (id: string, nombre: string, ts: Tradicional[]): CuadroNeg => {
    const s = (f: (x: Tradicional) => number) => ts.reduce((a, x) => a + f(x), 0)
    const ron = s((x) => x.ron[12])
    // IF&E: el volumen son las operaciones de financiamiento (créditos, seguros y fondos), también las del Canal Corporativo
    return { id, nombre, vol: s((x) => (x.split ? x.split.volIF[12] : x.vol[12])), fact: s((x) => x.fact[12]), mb: s((x) => x.mb[12]), mc: s((x) => x.mc[12]),
      gg: s((x) => x.gg[12]), ron, rej: ron * tasa }
  }
  const neg = (x: Tradicional) => (x.negocio === 'corp' && x.sub === 'ife' ? 'ife' : x.negocio)
  const filas = ORDEN_NEG.filter((n) => t.some((x) => neg(x) === n)).map((n) => fila(n, NOM_NEG[n], t.filter((x) => neg(x) === n)))
  const global = fila('global', 'Global', t); global.rej = c.niveles.rej[12]
  return { filas, global, tasa }
}
