// Cascada de costos (diseño acordado con Daniel, 11–14/12/2026): tres vistas del mismo presupuesto que llegan al mismo RON.
//  1 operación (MC) → 2a línea en la sede (RO de la línea) → 2b sede integral (RO de la sede) → 3 negocio (gastos nacionales,
//  provisiones, financieros, área de marketing) → 4 empresa (FU-003, gastos generales) = RON → participación e IR (solo empresa).
// Vista tradicional (contable): cada nivel baja a la operación por facturación; participación e IR no se dividen.
import type { Base, Pieza, Serie } from './motor'
import { impuestos } from '../formatos/fu003'

export const NOM_NEG: Record<string, string> = { unidades: 'Unidades', ife: 'IF&E', posv: 'Posventa', semi: 'Seminuevos', lub: 'Lubricantes', corp: 'Canal Corporativo', mkt: 'Marketing · área' }
const ORDEN_NEG = ['unidades', 'ife', 'posv', 'semi', 'lub', 'corp']
const SUB: Record<string, string> = { rep: 'Repuestos', taller: 'Taller', pyp: 'PyP', veh: 'Vehículos', ife: 'IF&E' }
const Z = (): Serie => Array(13).fill(0)
const sum = (...ss: (Serie | undefined)[]): Serie => { const r = Z(); ss.forEach((s) => s && s.forEach((v, i) => { r[i] += Number(v) || 0 })); return r }

/** Fila de una vista: valores de 12 meses + año. tipo marca el estilo. */
export interface FilaC { id: string; nombre: string; v: Serie; tipo: 'op' | 'gasto' | 'sub' | 'total' | 'sec'; nivel?: string; fact?: Serie }
export interface Tradicional { id: string; sede: string; negocio: string; sub?: string; nombre: string; vol: Serie; mb: Serie; fact: Serie; split?: Pieza['ifeSplit']; c1: Serie; c2a: Serie; c2b: Serie; c3: Serie; c4: Serie; ron: Serie }
export interface Cascada {
  porSede: FilaC[]; porNegocio: FilaC[]; tradicional: Tradicional[]
  niveles: { c1: Serie; c2a: Serie; c2b: Serie; c3: Serie; c4: Serie; ron: Serie; part: Serie; ir: Serie; rej: Serie }
  /** RON de cada vista (deben ser iguales) */
  cuadre: { sede: number; negocio: number; tradicional: number }
  hayEst: boolean
}

/** Sede de la pieza en la cascada: Seminuevos, Canal Corporativo y Lubricantes son sedes propias. */
export function sedeCascada(p: Pieza): string {
  if (p.negocio === 'semi') return 'SEMINUEVOS'
  if (p.negocio === 'corp') return 'CANAL CORPORATIVO'
  if (p.negocio === 'lub') return p.sede ? `LUBRICANTES ${p.sede}` : 'LUBRICANTES'
  return p.sede ?? 'NACIONAL'
}
/** Piezas que no reciben gastos generales (FU-003) en la vista tradicional: la venta de vehículos del Canal Corporativo. */
const sinGG = (p: Pieza) => p.negocio === 'corp' && p.sub !== 'ife'
/** Piezas que no reciben el área de marketing (marketing general): Canal Corporativo (vehículos), Seminuevos y Lubricantes. */
const sinMkt = (p: Pieza) => sinGG(p) || p.negocio === 'semi' || p.negocio === 'lub'
const titulo = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

export function calcularCascada(b: Base): Cascada {
  const ops = b.piezas.filter((p) => p.negocio !== 'mkt')
  const mkt = b.piezas.filter((p) => p.negocio === 'mkt')
  const S = (ps: Pieza[], k: 'c1' | 'c2a' | 'c2b' | 'c3' | 'fact') => sum(...ps.map((p) => p[k]))
  const area = S(mkt, 'c3')
  const c4 = b.est.hay ? b.est.total : Z()
  const c1 = S(ops, 'c1'), c2a = S(ops, 'c2a'), c2b = S(ops, 'c2b'), c3 = sum(S(ops, 'c3'), area)
  const ron = sum(c1, c2a, c2b, c3, c4)
  const imp = impuestos(ron)
  const negs = ORDEN_NEG.filter((n) => ops.some((p) => p.negocio === n))

  // ── Por sede: líneas → sede integral → RO de la sede; abajo los niveles 3 y 4
  const sedes = [...new Set(ops.map(sedeCascada))]
  const ordenS = (s: string) => { const i = b.sedes.indexOf(s); return i < 0 ? 50 + sedes.indexOf(s) : i }
  sedes.sort((a, c) => ordenS(a) - ordenS(c))
  const porSede: FilaC[] = []
  let cuS = 0, cuN = 0 // cuadre: cada vista se suma por su cuenta, fila por fila
  for (const s of sedes) {
    const ps = ops.filter((p) => sedeCascada(p) === s)
    porSede.push({ id: 's|' + s, nombre: titulo(s), v: Z(), tipo: 'sec' })
    for (const n of negs) {
      const pn = ps.filter((p) => p.negocio === n); if (!pn.length) continue
      porSede.push({ id: `s|${s}|${n}|mc`, nombre: `${NOM_NEG[n]} · MC de las operaciones`, v: S(pn, 'c1'), tipo: 'op', nivel: '1', fact: S(pn, 'fact') })
      porSede.push({ id: `s|${s}|${n}|2a`, nombre: `${NOM_NEG[n]} · gastos de la línea en la sede`, v: S(pn, 'c2a'), tipo: 'gasto', nivel: '2a' })
      porSede.push({ id: `s|${s}|${n}|ro`, nombre: `RO ${NOM_NEG[n]}`, v: sum(S(pn, 'c1'), S(pn, 'c2a')), tipo: 'sub' })
    }
    const g2b = S(ps, 'c2b')
    if (Math.abs(g2b[12]) > 0.5) porSede.push({ id: `s|${s}|2b`, nombre: 'Sede integral · costos comunes del local', v: g2b, tipo: 'gasto', nivel: '2b' })
    const roS = sum(S(ps, 'c1'), S(ps, 'c2a'), g2b); cuS += roS[12]
    porSede.push({ id: `s|${s}|ro`, nombre: `RO de la sede ${titulo(s)}`, v: roS, tipo: 'total', fact: S(ps, 'fact') })
  }
  const roSedes = sum(c1, c2a, c2b)
  porSede.push({ id: 'ro-sedes', nombre: 'Σ RO de las sedes', v: roSedes, tipo: 'total' })
  porSede.push({ id: 'n3', nombre: 'Nivel 3 · gastos de los negocios', v: Z(), tipo: 'sec' })
  for (const n of negs) { const g = S(ops.filter((p) => p.negocio === n), 'c3'); cuS += g[12]; if (Math.abs(g[12]) > 0.5) porSede.push({ id: 'n3|' + n, nombre: `${NOM_NEG[n]} · gastos nacionales del negocio`, v: g, tipo: 'gasto', nivel: '3' }) }
  if (mkt.length) porSede.push({ id: 'n3|mkt', nombre: 'Marketing · gastos del área', v: area, tipo: 'gasto', nivel: '3' })
  cuS += area[12] + c4[12]
  const pie = (pre: string): FilaC[] => [
    { id: pre + 'n4', nombre: 'Nivel 4 · gastos generales de la empresa (FU-003)', v: c4, tipo: 'gasto', nivel: '4' },
    { id: pre + 'ron', nombre: 'RON · resultado operativo neto', v: ron, tipo: 'total' },
    { id: pre + 'part', nombre: '(−) Participación de trabajadores · 8 %', v: imp.part, tipo: 'gasto', nivel: '5' },
    { id: pre + 'ir', nombre: '(−) Impuesto a la renta · 29.5 %', v: imp.ir, tipo: 'gasto', nivel: '5' },
    { id: pre + 'rej', nombre: 'Resultado del ejercicio', v: imp.rej, tipo: 'total' }]
  porSede.push(...pie('s|'))

  // ── Por negocio: sedes → gastos nacionales → resultado del negocio; la sede integral va aparte
  const porNegocio: FilaC[] = []
  for (const n of negs) {
    const pn = ops.filter((p) => p.negocio === n)
    porNegocio.push({ id: 'n|' + n, nombre: NOM_NEG[n], v: Z(), tipo: 'sec' })
    const ss = [...new Set(pn.map(sedeCascada))].sort((a, c) => ordenS(a) - ordenS(c))
    for (const s of ss) { const p = pn.filter((x) => sedeCascada(x) === s); porNegocio.push({ id: `n|${n}|${s}`, nombre: `${titulo(s)} · RO de la línea`, v: sum(S(p, 'c1'), S(p, 'c2a')), tipo: 'op', fact: S(p, 'fact') }) }
    const g3 = S(pn, 'c3')
    if (Math.abs(g3[12]) > 0.5) porNegocio.push({ id: `n|${n}|3`, nombre: 'Gastos nacionales del negocio', v: g3, tipo: 'gasto', nivel: '3' })
    const rn = sum(S(pn, 'c1'), S(pn, 'c2a'), g3); cuN += rn[12]
    porNegocio.push({ id: `n|${n}|res`, nombre: `Resultado ${NOM_NEG[n]}`, v: rn, tipo: 'total', fact: S(pn, 'fact') })
  }
  porNegocio.push({ id: 'res-neg', nombre: 'Σ resultado de los negocios', v: sum(c1, c2a, S(ops, 'c3')), tipo: 'total' })
  cuN += c2b[12] + area[12] + c4[12]
  porNegocio.push({ id: 'n|2b', nombre: 'Gastos comunes de sedes (sede integral)', v: c2b, tipo: 'gasto', nivel: '2b' })
  if (mkt.length) porNegocio.push({ id: 'n|mkt', nombre: 'Marketing · gastos del área', v: area, tipo: 'gasto', nivel: '3' })
  porNegocio.push(...pie('n|'))

  // ── Tradicional: cada operación recibe su parte de cada nivel por facturación (2a, 2b y 3 ya vienen así; el área de
  // marketing y el nivel 4 se reparten sobre la facturación de toda la empresa, mes a mes)
  // El Canal Corporativo (venta de vehículos) no participa de los gastos generales (nivel 4): se reparten entre los demás.
  // El área de marketing (marketing general) tampoco va a Corporativo, Seminuevos ni Lubricantes.
  const factT = S(ops, 'fact'), factT4 = S(ops.filter((p) => !sinGG(p)), 'fact'), factTM = S(ops.filter((p) => !sinMkt(p)), 'fact')
  const porFact = (total: Serie, f: Serie | undefined, base = factT): Serie => { const r = Z(); for (let i = 0; i < 12; i++) { r[i] = base[i] ? total[i] * (Number(f?.[i]) || 0) / base[i] : 0; r[12] += r[i] } return r }
  // si algún mes no tiene facturación, ese monto no se puede repartir: se suma al primer mes con facturación del año
  const resto = (total: Serie, base = factT) => { let x = 0; for (let i = 0; i < 12; i++) if (!base[i]) x += total[i]; return x }
  const sinRep = resto(area, factTM) + resto(c4, factT4)
  const tradicional: Tradicional[] = ops.map((p, k) => {
    const t3 = sum(p.c3, sinMkt(p) ? Z() : porFact(area, p.fact, factTM)), t4 = sinGG(p) ? Z() : porFact(c4, p.fact, factT4)
    const nombre = [titulo(sedeCascada(p)), NOM_NEG[p.negocio], p.marca, p.sub ? SUB[p.sub] ?? p.sub : null].filter(Boolean).join(' · ')
    return { id: 't' + k, sede: sedeCascada(p), negocio: p.negocio, sub: p.sub, nombre, vol: p.vol ?? Z(), mb: p.mb ?? Z(), fact: p.fact ?? Z(), split: p.ifeSplit, c1: p.c1 ?? Z(), c2a: p.c2a ?? Z(), c2b: p.c2b ?? Z(), c3: t3, c4: t4,
      ron: sum(p.c1, p.c2a, p.c2b, t3, t4) }
  }).sort((a, c) => ordenS(a.sede) - ordenS(c.sede) || ORDEN_NEG.indexOf(a.negocio) - ORDEN_NEG.indexOf(c.negocio) || a.nombre.localeCompare(c.nombre, 'es'))
  if (Math.abs(sinRep) > 0.5 && tradicional.length) { const t = tradicional.find((x) => !['corp', 'semi', 'lub'].includes(x.negocio) || (x.negocio === 'corp' && x.sub === 'ife')) ?? tradicional[0]; t.c4[12] += sinRep; t.ron[12] += sinRep }

  return {
    porSede, porNegocio, tradicional,
    niveles: { c1, c2a, c2b, c3, c4, ron, part: imp.part, ir: imp.ir, rej: imp.rej },
    cuadre: { sede: cuS, negocio: cuN, tradicional: tradicional.reduce((a, t) => a + t.ron[12], 0) },
    hayEst: b.est.hay,
  }
}

/** Cuadro por negocio (vista tradicional): volumen, facturación, MB, MC (nivel 1), RO (hasta la sede integral),
 *  RON (con su parte del nivel 3, del área de marketing y de FU-003, por facturación) y resultado del ejercicio.
 *  La participación y el IR son de la empresa: aquí se muestran a la tasa efectiva de la empresa (resultado ÷ RON),
 *  solo como referencia. */
export interface CuadroNeg { id: string; nombre: string; vol: number; fact: number; mb: number; mc: number; ro: number; ron: number; rej: number }
export function cuadroNegocios(c: Cascada): { filas: CuadroNeg[]; global: CuadroNeg; tasa: number } {
  const t = c.tradicional
  const tasa = c.niveles.ron[12] ? c.niveles.rej[12] / c.niveles.ron[12] : 0
  const fila = (id: string, nombre: string, ts: Tradicional[]): CuadroNeg => {
    const s = (f: (x: Tradicional) => number) => ts.reduce((a, x) => a + f(x), 0)
    const ron = s((x) => x.ron[12])
    return { id, nombre, vol: s((x) => x.vol[12]), fact: s((x) => x.fact[12]), mb: s((x) => x.mb[12]), mc: s((x) => x.c1[12]),
      ro: s((x) => x.c1[12] + x.c2a[12] + x.c2b[12]), ron, rej: ron * tasa }
  }
  const filas: CuadroNeg[] = []
  // El IF&E del Canal Corporativo va en las columnas de IF&E (intermediación y equipamiento), no en Corporativo
  const neg = (x: Tradicional) => (x.negocio === 'corp' && x.sub === 'ife' ? 'ife' : x.negocio)
  for (const n of ORDEN_NEG.filter((n) => t.some((x) => neg(x) === n))) {
    const ts = t.filter((x) => neg(x) === n)
    if (n !== 'ife' || !ts.some((x) => x.split)) { filas.push(fila(n, NOM_NEG[n], ts)); continue }
    // IF&E: intermediación financiera y equipamiento; los gastos (niveles 2a a 4) se reparten entre ambos por facturación
    const parte = (k: 'IF' | 'Eq'): CuadroNeg => {
      let vol = 0, fact = 0, mb = 0, mc = 0, ro = 0, ron = 0
      for (const x of ts) {
        const sp = x.split; if (!sp) continue
        const f = k === 'IF' ? sp.factIF[12] : sp.factEq[12], m = k === 'IF' ? sp.mbIF[12] : sp.mbEq[12]
        const sh = x.fact[12] ? f / x.fact[12] : 0.5
        // costos directos entre MB y MC (el IF&E del Canal Corporativo los tiene) también por facturación
        const c = m + sh * (x.c1[12] - x.mb[12])
        vol += k === 'IF' ? sp.volIF[12] : sp.volEq[12]; fact += f; mb += m; mc += c
        ro += c + sh * (x.c2a[12] + x.c2b[12]); ron += c + sh * (x.c2a[12] + x.c2b[12] + x.c3[12] + x.c4[12])
      }
      return { id: 'ife' + k, nombre: k === 'IF' ? 'Intermediación financiera' : 'Equipamiento', vol, fact, mb, mc, ro, ron, rej: ron * tasa }
    }
    filas.push(parte('IF'), parte('Eq'))
  }
  const global = fila('global', 'Global', t); global.rej = c.niveles.rej[12]
  return { filas, global, tasa }
}
