import { useEffect, useMemo, useRef, useState } from 'react'
import { sb } from '../lib/supabase'
import { useSesion } from '../lib/sesion'
import { useCatalogo } from '../lib/catalogo'
import { usePermisos } from '../lib/permisos'
import { calcularBase, type Serie } from '../resumen/motor'
import { calcularCascada, type Tradicional } from '../resumen/cascada'
import { cargarDatosResumen, type DatosResumen } from '../resumen/cargar'
import './presupuesto.css'
import CascadaVista from './CascadaVista'

// ───────────────────────── Vista por sede (datos en vivo del motor del Resumen, IF&E independiente) ─────────────────────────
type Neg = 'unid' | 'posv' | 'fin' | 'semi' | 'lub' | 'corp'
type Met = 'vol' | 'fact' | 'mb' | 'mc' | 'gg' | 'ron' | 'rej'
type Valores = [number | null, number, number, number, number, number] // volumen, facturación, MB, MC, gastos generales, RON (año)
const NEG: Record<Neg, string> = { unid: 'Unidades', posv: 'Posventa', fin: 'Financiamiento', semi: 'Seminuevos', lub: 'Lubricantes', corp: 'Canal Corporativo' }
const COL: Record<Neg, string> = { unid: '#C98B1D', posv: '#2F5BD3', fin: '#1E7A4C', semi: '#7A6F5F', lub: '#8A4B12', corp: '#3F6E8C' }
const VOL: Record<Neg, string | null> = { unid: 'Unidades', posv: 'Pasos', fin: null, semi: 'Unidades', lub: 'Barriles', corp: 'Unidades' }
const MET: Record<Met, string> = { vol: 'Volumen', fact: 'Facturación', mb: 'MB', mc: 'MC', gg: 'Gastos generales', ron: 'RON', rej: 'Resul. Ejercicio' }
/** líneas de cada negocio; el resultado del ejercicio es solo de la empresa */
const DE_NEG: Met[] = ['vol', 'fact', 'mb', 'mc', 'gg', 'ron']
const CON_PCT: Met[] = ['mb', 'mc', 'gg', 'ron']
const DE_SEDE: Neg[] = ['unid', 'posv', 'fin']
const ORDEN = ['AREQUIPA', 'CUSCO', 'ICA', 'JULIACA', 'TRUJILLO', 'PIURA']
const INI: Record<string, string> = { AREQUIPA: 'AQ', CUSCO: 'CU', ICA: 'IC', JULIACA: 'JU', TRUJILLO: 'TR', PIURA: 'PI', Seminuevos: 'SN', Lubricantes: 'LU', 'Canal Corporativo': 'CC' }
const SOLOS = ['Seminuevos', 'Lubricantes', 'Canal Corporativo']
const NEG_FILA: Record<string, Neg> = { unidades: 'unid', posv: 'posv', ife: 'fin', semi: 'semi', lub: 'lub', corp: 'corp' }

const nombre = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()
const fmt = (v: number | null) => v == null ? '–' : (v < 0 ? '(' : '') + Math.abs(Math.round(v)).toLocaleString('en-US') + (v < 0 ? ')' : '')
const mill = (v: number) => (v < 0 ? '-' : '') + 'US$ ' + (Math.abs(v) / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' M'
const pct = (a: number, b: number) => b ? (a / b * 100).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '–'
const leer = (k: string) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(v) ? v as string[] : [] } catch { return [] } }
const guardarLS = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }

/** Suma las operaciones de la cascada (MC, gastos generales y RON ya asignados) por tarjeta (sede o negocio sin sede) y negocio. */
/** negocios que se abren por marca al hacer clic en su título */
const POR_MARCA: Neg[] = ['unid', 'posv', 'fin']
const vacio = (n: Neg): Valores => [n === 'fin' ? null : 0, 0, 0, 0, 0, 0]
function sumar(v: Valores, t: Tradicional) {
  if (v[0] != null) v[0] += Number(t.vol[12]) || 0
  v[1] += t.fact[12]; v[2] += t.mb[12]; v[3] += t.mc[12]; v[4] += t.gg[12]; v[5] += t.ron[12]
}
/** tarjeta de la operación: su sede, o Seminuevos / Lubricantes / Canal Corporativo (que no tienen sede) */
const tarjetaDe = (t: Tradicional) => t.negocio === 'semi' ? 'Seminuevos' : t.negocio === 'lub' ? 'Lubricantes' : t.negocio === 'corp' ? 'Canal Corporativo' : t.sede
function armarDatos(filas: Tradicional[]) {
  const D: Record<string, Partial<Record<Neg, Valores>>> = {}
  /** sede → negocio → marca (solo Unidades, Posventa y Financiamiento) */
  const DM: Record<string, Partial<Record<Neg, Record<string, Valores>>>> = {}
  for (const f of filas) {
    // el IF&E del Canal Corporativo va como Financiamiento dentro de su tarjeta
    const n = f.negocio === 'corp' && f.sub === 'ife' ? 'fin' : NEG_FILA[f.negocio]; if (!n) continue
    const t = tarjetaDe(f)
    sumar((D[t] ??= {})[n] ??= vacio(n), f)
    if (POR_MARCA.includes(n) && f.negocio !== 'corp') { const m = f.marca ?? 'Sin marca'; sumar(((DM[t] ??= {})[n] ??= {})[m] ??= vacio(n), f) }
  }
  const sedes = Object.keys(D).filter((s) => !SOLOS.includes(s))
    .sort((a, b) => (ORDEN.indexOf(a) + 1 || 99) - (ORDEN.indexOf(b) + 1 || 99) || a.localeCompare(b))
  return { D, DM, sedes }
}

function Multi<K extends string>({ id, titulo, todos, items, sel, onCambio, abierto, setAbierto }: {
  id: string; titulo: string; todos: string; items: [K, string][]; sel: K[]; onCambio: (v: K[]) => void; abierto: string; setAbierto: (v: string) => void
}) {
  const ks = items.map(([k]) => k), on = (k: K) => !sel.length || sel.includes(k)
  const txt = !sel.length ? todos : sel.length <= 2 ? sel.map((k) => items.find(([x]) => x === k)?.[1] ?? '').filter(Boolean).join(', ') || 'Ninguno' : `${sel.length} elegidos`
  const cambiar = (k: K, marcado: boolean) => {
    let s = !sel.length ? [...ks] : [...sel]
    s = marcado ? [...new Set([...s, k])] : s.filter((x) => x !== k)
    onCambio(s.length === ks.length ? [] : s.length ? ks.filter((x) => s.includes(x)) : ['__ninguno' as K])
  }
  return (
    <div className="pp-campo">
      <span id={`l-${id}`}>{titulo}</span>
      <div className={'pp-multi' + (sel.length ? ' activo' : '')} onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-haspopup="true" aria-expanded={abierto === id} aria-labelledby={`l-${id}`}
          onClick={() => setAbierto(abierto === id ? '' : id)}>{txt}</button>
        {abierto === id && (
          <div className="pp-panel">
            <label className="todos"><input type="checkbox" checked={!sel.length} onChange={() => onCambio([])} /> {todos}</label>
            {items.map(([k, t]) => <label key={k}><input type="checkbox" checked={on(k)} onChange={(e) => cambiar(k, e.target.checked)} /> {t}</label>)}
          </div>
        )}
      </div>
    </div>
  )
}

function PorSede({ datos, error, emp, propio }: { datos: ReturnType<typeof armarDatos> | null; error: string; emp: { ron: Serie | null; rej: Serie | null; hayEst: boolean }; propio: boolean }) {
  const [fNeg, setFNeg] = useState<Neg[]>(() => leer('ppto-sis-fneg') as Neg[])
  const [fSede, setFSede] = useState<string[]>(() => leer('ppto-sis-fsede'))
  const [fMet, setFMet] = useState<Met[]>(() => leer('ppto-sis-fmet') as Met[])
  const [abierto, setAbierto] = useState('')
  // detalle por marca: sede (o «Global») y negocio; «saliendo» anima la vuelta antes de cambiar de vista
  const [detalle, setDetalle] = useState<{ s: string; n: Neg } | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  const arriba = useRef<HTMLDivElement>(null)
  const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const ir = (d: { s: string; n: Neg } | null) => {
    const cambiar = () => { setDetalle(d); setSaliendo(false); arriba.current?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' }) }
    if (reducido) { cambiar(); return }
    setSaliendo(true); window.setTimeout(cambiar, 260)
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && detalle) ir(null) }
    document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc)
  })
  useEffect(() => { guardarLS('ppto-sis-fneg', fNeg); guardarLS('ppto-sis-fsede', fSede); guardarLS('ppto-sis-fmet', fMet) }, [fNeg, fSede, fMet])
  useEffect(() => {
    const cerrar = () => setAbierto(''), esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto('') }
    document.addEventListener('click', cerrar); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('click', cerrar); document.removeEventListener('keydown', esc) }
  }, [])

  const filtros = datos && (
    <section className="pp-filtros" aria-label="Filtros">
      <Multi id="neg" titulo="Negocio" todos="Todos los negocios" items={Object.entries(NEG) as [Neg, string][]} sel={fNeg} onCambio={setFNeg} abierto={abierto} setAbierto={setAbierto} />
      <Multi id="sede" titulo="Sede" todos="Todas las sedes" items={[...datos.sedes.map((s) => [s, nombre(s)] as [string, string]), ['sin', 'Sin sede (Seminuevos, Lubricantes y Canal Corporativo)']]}
        sel={fSede} onCambio={setFSede} abierto={abierto} setAbierto={setAbierto} />
      <Multi id="met" titulo="Mostrar" todos="Todos los valores" items={Object.entries(MET) as [Met, string][]} sel={fMet} onCambio={setFMet} abierto={abierto} setAbierto={setAbierto} />
    </section>
  )
  if (error) return <p className="pp-vacio malo">No se pudo cargar el presupuesto: {error}</p>
  if (!datos) return <p className="pp-vacio">Calculando el presupuesto de toda la empresa…</p>

  const { D, DM, sedes } = datos
  const okNeg = (n: Neg) => !fNeg.length || fNeg.includes(n), okSede = (s: string) => !fSede.length || fSede.includes(s)
  const mets = (Object.keys(MET) as Met[]).filter((m) => !fMet.length || fMet.includes(m))
  const todos = !fNeg.length && !fSede.length
  const armar = (s: string) => {
    const negs = (Object.keys(NEG) as Neg[]).filter((n) => okNeg(n) && D[s]?.[n])
    const pend = sedes.includes(s) && !propio ? DE_SEDE.filter((n) => okNeg(n) && !D[s]?.[n]) : []
    const t = [1, 2, 3, 4, 5].map((i) => negs.reduce((a, n) => a + (D[s][n]![i] as number), 0))
    return { s, negs, pend, fact: t[0], mb: t[1], mc: t[2], gg: t[3], ron: t[4] }
  }
  const cards = sedes.filter(okSede).map(armar).filter((c) => c.negs.length || c.pend.length)
  const solos = okSede('sin') ? SOLOS.filter((s) => D[s]).map(armar).filter((c) => c.negs.length) : []
  const todas = [...cards, ...solos]
  const T = todas.reduce((a, c) => ({ fact: a.fact + c.fact, mb: a.mb + c.mb, mc: a.mc + c.mc, gg: a.gg + c.gg, ron: a.ron + c.ron }), { fact: 0, mb: 0, mc: 0, gg: 0, ron: 0 })
  const uni = cards.reduce((a, c) => a + (c.negs.includes('unid') ? (D[c.s].unid![0] ?? 0) : 0), 0)
  const maxF = Math.max(...todas.map((c) => c.fact), 1)
  const negsG = (Object.keys(NEG) as Neg[]).filter((n) => todas.some((c) => c.negs.includes(n)))
  const G: Partial<Record<Neg, Valores>> = Object.fromEntries(negsG.map((n) => [n, [0, 1, 2, 3, 4, 5].map((i) =>
    i === 0 && n === 'fin' ? null : todas.reduce((a, c) => a + (c.negs.includes(n) ? Number(D[c.s][n]![i]) || 0 : 0), 0)) as Valores]))

  const tarjeta = (c: { s: string; negs: Neg[]; pend: Neg[]; fact: number }, vals: Partial<Record<Neg, Valores>>, pos: string, cls: string, maxi: number, titulo: string) => (
    <article key={c.s} className={'pp-sede ' + cls}>
      <div className="pp-cab"><span className="pp-pos">{pos}</span><h2>{titulo}</h2></div>
      <div className="pp-tot">{mill(c.fact)}<small>{pct(c.fact, T.fact)} del total</small></div>
      <div className="pp-barra" role="img" aria-label={`Participación en la facturación: ${pct(c.fact, T.fact)}`}><div style={{ width: `${(c.fact / maxi * 100).toFixed(1)}%` }} /></div>
      {(Object.keys(NEG) as Neg[]).filter((n) => c.negs.includes(n) || c.pend.includes(n)).map((n) => {
        const v = vals[n]
        return (
          <div key={n} className="pp-neg" style={{ ['--c' as string]: COL[n] }}>
            {v && POR_MARCA.includes(n) && (c.s === 'Global' || DM[c.s]?.[n])
              ? <button type="button" className="pp-abrir" onClick={() => ir({ s: c.s, n })} title={`Ver ${NEG[n]} por marca`}><b>{NEG[n]}</b><span aria-hidden="true">por marca ›</span></button>
              : <b>{NEG[n]}</b>}
            {mets.filter((m) => DE_NEG.includes(m) && (m !== 'vol' || VOL[n])).map((m) => {
              const i = DE_NEG.indexOf(m), lab = m === 'vol' ? '# ' + VOL[n] : MET[m], conPct = CON_PCT.includes(m)
              if (!v) return <div key={m} className="pp-kv"><i>{lab}</i><span className="pv">Pendiente</span>{conPct ? <em className="pp-pct pp-pp">%</em> : <em />}</div>
              const x = v[i]; const neg = x != null && x < 0
              return <div key={m} className="pp-kv"><i>{lab}</i><span className={neg ? 'n' : ''}>{fmt(x)}</span>{conPct ? <em className={'pp-pct' + (neg ? ' n' : '')}>{pct(x ?? 0, v[1])}</em> : <em />}</div>
            })}
          </div>
        )
      })}
      {cls === 'global' && !propio && mets.includes('rej') && (
        <div className="pp-neg pp-empresa" style={{ ['--c' as string]: '#1F1E1B' }}>
          <b>Empresa</b>
          {emp.rej && todos ? <div className="pp-kv"><i>{MET.rej}</i><span className={emp.rej[12] < 0 ? 'n' : ''}>{fmt(emp.rej[12])}</span><em className={'pp-pct' + (emp.rej[12] < 0 ? ' n' : '')}>{pct(emp.rej[12], T.fact)}</em></div>
            : <div className="pp-kv"><i>{MET.rej}</i><span className="pv">{emp.rej ? 'Solo empresa' : 'Pendiente'}</span><em className="pp-pct pp-pp">%</em></div>}
        </div>
      )}
    </article>
  )
  const cols = `repeat(${cards.length + (solos.length ? 1 : 0)},minmax(0,1fr))${todas.length > 1 ? ' minmax(0,1.6fr)' : ''}`

  // ── detalle por marca de un negocio (en una sede o en todas las sedes visibles)
  const vistaDetalle = (() => {
    if (!detalle) return null
    const { s, n } = detalle
    const fuentes = s === 'Global' ? cards.map((c) => c.s) : [s]
    const marcas: Record<string, Valores> = {}
    fuentes.forEach((sd) => Object.entries(DM[sd]?.[n] ?? {}).forEach(([m, v]) => {
      const t = marcas[m] ??= vacio(n); v.forEach((x, i) => { if (x != null && t[i] != null) (t[i] as number) += x })
    }))
    const lista = Object.entries(marcas).sort((a, b) => b[1][1] - a[1][1])
    const tot = lista.reduce((t, [, v]) => { v.forEach((x, i) => { if (x != null && t[i] != null) (t[i] as number) += x }); return t }, vacio(n))
    const maxM = Math.max(...lista.map(([, v]) => v[1]), 1)
    const filas = (v: Valores) => mets.filter((m) => DE_NEG.includes(m) && (m !== 'vol' || VOL[n])).map((m) => {
      const i = DE_NEG.indexOf(m), x = v[i], neg = x != null && x < 0
      return <div key={m} className="pp-kv"><i>{m === 'vol' ? '# ' + VOL[n] : MET[m]}</i><span className={neg ? 'n' : ''}>{fmt(x)}</span>{CON_PCT.includes(m) ? <em className={'pp-pct' + (neg ? ' n' : '')}>{pct(x ?? 0, v[1])}</em> : <em />}</div>
    })
    const titulo = s === 'Global' ? 'Todas las sedes' : nombre(s)
    return (
      <div className={'pp-detalle' + (saliendo ? ' pp-sale' : '')} style={{ ['--c' as string]: COL[n] }}>
        <div className="pp-det-cab pp-anim" style={{ ['--i' as string]: 0 }}>
          <button type="button" className="pp-volver" onClick={() => ir(null)}>‹ Volver a las sedes</button>
          <div><h2>{titulo} · {NEG[n]} <span>por marca</span></h2>
            <p>{lista.length} marca{lista.length === 1 ? '' : 's'} · {mill(tot[1])} de facturación · MC {mill(tot[3])} ({pct(tot[3], tot[1])}) · RON {mill(tot[5])} ({pct(tot[5], tot[1])})</p></div>
        </div>
        <div className="pp-marcas">
          {lista.map(([m, v], k) => (
            <article key={m} className="pp-sede pp-anim" style={{ ['--i' as string]: k + 1 }}>
              <div className="pp-cab"><span className="pp-pos">{m.slice(0, 2).toUpperCase()}</span><h2>{m}</h2></div>
              <div className="pp-tot">{mill(v[1])}<small>{pct(v[1], tot[1])} de {NEG[n].toLowerCase()}</small></div>
              <div className="pp-barra" role="img" aria-label={`Participación: ${pct(v[1], tot[1])}`}><div style={{ width: `${(v[1] / maxM * 100).toFixed(1)}%` }} /></div>
              <div className="pp-neg">{filas(v)}</div>
            </article>
          ))}
          <article className="pp-sede global pp-anim" style={{ ['--i' as string]: lista.length + 1 }}>
            <div className="pp-cab"><span className="pp-pos">Σ</span><h2>Total {NEG[n].toLowerCase()}</h2></div>
            <div className="pp-tot">{mill(tot[1])}<small>{titulo}</small></div>
            <div className="pp-barra"><div style={{ width: '100%' }} /></div>
            <div className="pp-neg">{filas(tot)}</div>
          </article>
        </div>
        {n === 'posv' && <p className="pp-nota">Posventa por marca suma Repuestos, Taller y PyP; los pasos vehiculares son de Taller.</p>}
      </div>
    )
  })()

  return (
    <>
      {filtros}
      <section className="pp-total" aria-label="Total Presupuesto Incamotors">
        <h2><span className="pp-pos">IM</span>{propio ? 'Total de tu presupuesto' : 'Total Presupuesto Incamotors'} <span className="pp-moneda mini">US$ sin IGV</span></h2>
        <div className="pp-kpis">
          <div className="pp-kpi oro"><span>Facturación</span><b>{mill(T.fact)}</b><i>{todas.length} etiqueta{todas.length === 1 ? '' : 's'} visibles</i></div>
          <div className="pp-kpi"><span>MB</span><b>{mill(T.mb)}</b><i><strong>{pct(T.mb, T.fact)}</strong> de la facturación</i></div>
          <div className="pp-kpi"><span>MC</span><b>{mill(T.mc)}</b><i><strong>{pct(T.mc, T.fact)}</strong> de la facturación</i></div>
          <div className="pp-kpi"><span>Gastos generales</span><b>{mill(T.gg)}</b><i>{emp.hayEst ? <><strong>{pct(T.gg, T.fact)}</strong> · FU-003 por facturación</> : 'Falta cargar FU-003'}</i></div>
          <div className="pp-kpi"><span>RON</span><b>{mill(T.ron)}</b><i><strong>{pct(T.ron, T.fact)}</strong> de la facturación</i></div>
          {!propio && <>{emp.rej && todos ? <div className="pp-kpi"><span>Resul. Ejercicio</span><b>{mill(emp.rej[12])}</b><i>Tras 8% participación y 29.5% IR</i></div>
            : <div className="pp-kpi pend"><span>Resul. Ejercicio</span><b>{emp.rej ? 'Solo empresa' : 'Pendiente'}</b><i>RON − 8% participación − 29.5% IR</i></div>}</>}
          {okNeg('unid') && uni > 0 && <div className="pp-kpi"><span>Vehículos nuevos</span><b>{fmt(uni)}</b><i>unidades en el año</i></div>}
        </div>
      </section>
      <div ref={arriba} />
      {detalle ? vistaDetalle : todas.length ? (
        <div className={'pp-tablero pp-entra' + (saliendo ? ' pp-sale' : '')} style={{ ['--cols' as string]: cols }}>
          {cards.map((c) => tarjeta(c, D[c.s], INI[c.s] ?? c.s.slice(0, 2), '', maxF, nombre(c.s)))}
          {solos.length > 0 && <div className="pp-pila">{solos.map((c) => tarjeta(c, D[c.s], INI[c.s], 'solo', maxF, c.s))}</div>}
          {todas.length > 1 && tarjeta({ s: 'Global', negs: negsG, pend: [], fact: T.fact }, G, 'G', 'global', T.fact, 'Global')}
        </div>
      ) : <p className="pp-vacio">No hay datos para esta combinación: Seminuevos y Lubricantes no tienen sede. Cambia el negocio o la sede.</p>}
      <p className="pp-aviso"><b>Versión 1 del presupuesto</b> · Montos aproximados, aún pendientes de afinar gastos y costos.</p>
      <p className="pp-nota">Cifras en vivo: salen de lo que cada responsable guardó en los formatos. MB = margen final (MB3). <b>MC</b> = margen de contribución: MB menos todos los gastos del negocio que no son gastos generales (directos, de la línea en la sede, la sede integral con alquiler y depreciación, los gastos nacionales del negocio, provisiones y el área de marketing). <b>Gastos generales</b> = FU-003 (áreas de backoffice y conceptos de empresa), repartidos por facturación a todas las líneas, marcas y sedes. <b>RON</b> = MC menos los gastos generales. <b>Resultado del ejercicio</b> = RON menos 8% de participación de trabajadores y 29.5% de impuesto a la renta sobre el saldo; se calcula solo para toda la empresa, sin filtros. % sobre la facturación de cada negocio. Posventa = Repuestos + Taller + PyP (pasos de Taller). Financiamiento = IF&amp;E en modo independiente (en el Canal Corporativo, su IF&amp;E). Seminuevos, Lubricantes y Canal Corporativo no tienen sede. «Global» suma todo lo que muestran los filtros.</p>
    </>
  )
}

// ───────────────────────── Metodología: diagrama de factores (se guarda en ajustes.metodologia) ─────────────────────────
type Tipo = 'e' | 'p' | 'l'
interface Factor { k: Tipo; t: string; d: string }
interface Nivel { titulo: string; factores: Factor[] }
const limpiar = (ns: unknown): Nivel[] => (Array.isArray(ns) ? ns : []).slice(0, 12).map((n: { titulo?: unknown; factores?: unknown }) => ({
  titulo: String(n?.titulo || 'Nivel').slice(0, 80),
  factores: (Array.isArray(n?.factores) ? n.factores : []).slice(0, 40).map((f: { k?: unknown; t?: unknown; d?: unknown }) => ({
    k: (['e', 'p', 'l'].includes(f?.k as string) ? f.k : 'e') as Tipo, t: String(f?.t || '').slice(0, 80), d: String(f?.d || '').slice(0, 120) })),
}))
/** Diagrama base (versión que Daniel dejó en la página HTML el 02/12/2026); se usa mientras no haya uno guardado en ajustes. */
const MET_BASE = [{"titulo": "Mercado global", "factores": [{"k": "e", "t": "Valores", "d": "Precio Oro, Cobre, Petróleo"}, {"k": "e", "t": "Estabilidad global", "d": "Guerras, Medio Oriente."}, {"k": "e", "t": "Tasas de interés", "d": "EE. UU., Japón, China"}, {"k": "e", "t": "Fletes, Logística y Aranceles", "d": "Costo y plazo del stock"}]}, {"titulo": "Mercado Perú", "factores": [{"k": "e", "t": "Fenómeno del Niño", "d": "Súper Niño"}, {"k": "e", "t": "Tipo de cambio", "d": "Sol vs Dólar"}, {"k": "e", "t": "PBI", "d": "INEI y Actividades Economicas"}, {"k": "e", "t": "Estabilidad política", "d": "Primer año completo del nuevo gobierno"}, {"k": "e", "t": "Tasas BCRP y crédito", "d": "Bancos y cajas · crédito vehicular"}, {"k": "e", "t": "Inversión minera", "d": "Proyectos del sur"}, {"k": "e", "t": "Conflictos sociales y bloqueos", "d": "Carreteras del sur"}, {"k": "e", "t": "Puerto de Chancay", "d": "Importación desde Asia"}, {"k": "e", "t": "Empleo formal y remesas", "d": "Capacidad de pago"}]}, {"titulo": "Parque Automotriz", "factores": [{"k": "e", "t": "Decisiones de marca", "d": "Portafolio · Precio · Stock"}, {"k": "e", "t": "Marcas chinas nuevas, Eléctricos e híbridos", "d": ""}, {"k": "e", "t": "Políticas del Sector", "d": "Antigüedad, Ambiente"}]}, {"titulo": "Unidades", "factores": [{"k": "p", "t": "Performance de marca - MARKET SHARE", "d": ""}, {"k": "p", "t": "Marketing", "d": "Presencia de marcas y desarrollo"}, {"k": "p", "t": "TROPICALIZACIÓN", "d": ""}, {"k": "p", "t": "Venta digital y nuevos canales", "d": ""}, {"k": "p", "t": "Punto de Equilibrio y Gastos Fijos", "d": ""}, {"k": "p", "t": "Vendedores 360", "d": "Los mejores Vendedores"}, {"k": "p", "t": "Stocks", "d": "Buen Stock."}]}, {"titulo": "Financiamiento y Equipamiento", "factores": [{"k": "e", "t": "Tasas y Endudamiento", "d": ""}, {"k": "p", "t": "Oferta Propuesta", "d": "Convenios Realizados"}, {"k": "p", "t": "Productos Propios", "d": "Mejores que la Competencia"}]}, {"titulo": "Posventa", "factores": [{"k": "e", "t": "Competencia en posventa", "d": "Multimarca · repuestos alternativos"}, {"k": "p", "t": "Indice de Absorción", "d": ""}]}, {"titulo": "Seminuevos", "factores": [{"k": "e", "t": "Usados y valor de reventa", "d": ""}, {"k": "p", "t": "Propuesta de Valor y Garantia", "d": ""}]}, {"titulo": "Nuevo nivel.", "factores": []}]
const FLECHA = <svg viewBox="0 0 34 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M32 10H3M10 3l-7 7 7 7" /></svg>
const BAJA = <div className="pp-baja" aria-hidden="true"><svg viewBox="0 0 20 30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v25M3 20l7 7 7-7" /></svg></div>

function Metodologia() {
  const { esAdmin } = useSesion()
  const [diag, setDiag] = useState<Nivel[] | null>(null)
  const [estado, setEstado] = useState<{ t: string; mal?: boolean }>({ t: '' })
  const [editando, setEditando] = useState(false)
  const [obj, setObj] = useState<{ n: number; f?: number } | null>(null)
  const [form, setForm] = useState({ t: '', d: '', k: 'e' as Tipo, n: 0 })
  const [armado, setArmado] = useState(false)
  const dlg = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    sb().from('ajustes').select('valor').eq('clave', 'metodologia').maybeSingle().then(({ data, error }) => {
      if (error) setEstado({ t: 'No se pudo leer el diagrama: ' + error.message, mal: true })
      const guardado = (data?.valor as { niveles?: unknown } | null)?.niveles
      setDiag(limpiar(Array.isArray(guardado) && guardado.length ? guardado : MET_BASE))
    })
  }, [])
  useEffect(() => { if (obj) dlg.current?.showModal(); else dlg.current?.close() }, [obj])

  const guardar = async (nuevo: Nivel[]) => {
    setDiag(nuevo); setEstado({ t: 'Guardando…' })
    const { error } = await sb().from('ajustes').upsert({ clave: 'metodologia', valor: { niveles: nuevo, version: 1 } })
    setEstado(error ? { t: 'No se pudo guardar: ' + error.message, mal: true } : { t: 'Guardado' })
  }
  const abrir = (n: number, f?: number) => {
    if (!editando || !diag) return
    const nuevo = f === -1, ft = f !== undefined && !nuevo ? diag[n].factores[f] : { t: '', d: '', k: (n === diag.length - 1 ? 'p' : 'e') as Tipo }
    setForm({ t: f !== undefined ? ft.t : diag[n].titulo, d: ft.d, k: ft.k, n }); setArmado(false); setObj({ n, f })
  }
  const aplicar = (borrar: boolean) => {
    if (!obj || !diag) return
    const D: Nivel[] = JSON.parse(JSON.stringify(diag)), { n, f } = obj, t = form.t.trim().slice(0, 80)
    if (f === undefined) { if (borrar) { if (D.length > 1) D.splice(n, 1) } else if (t) D[n].titulo = t; else return }
    else {
      const fs = D[n].factores
      if (borrar) { if (f >= 0) fs.splice(f, 1) }
      else if (t) {
        const nf = { t, d: form.d.trim().slice(0, 120), k: form.k }
        if (f >= 0 && form.n === n) fs[f] = nf; else { if (f >= 0) fs.splice(f, 1); (D[form.n] ?? D[n]).factores.push(nf) }
      } else return
    }
    setObj(null); void guardar(D)
  }
  const tecla = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }
  const rb = editando ? { role: 'button', tabIndex: 0 } : {}

  if (!diag) return <p className="pp-vacio">Cargando la metodología…</p>
  const esF = obj?.f !== undefined, nuevoF = obj?.f === -1
  return (
    <div className={editando ? 'editando' : ''}>
      <div className="pp-met-intro">
        <div><h2>Cómo se arma el presupuesto</h2><p>Los factores que mueven la venta, del mercado global hasta cada sede.</p></div>
        <div className="pp-met-acc">
          <div className="pp-leyenda" aria-label="Leyenda"><span><i className="e" />e · Externo, no depende de nosotros</span><span><i className="p" />p · Propio, depende de nosotros</span><span><i className="l" />Local de cada sede</span></div>
          <span className={'pp-met-estado' + (estado.mal ? ' mal' : '')} role="status" aria-live="polite">{estado.t}</span>
          {esAdmin && <button type="button" className="pp-btn-ed" aria-pressed={editando} onClick={() => setEditando(!editando)}>{editando ? 'Terminar edición' : 'Editar diagrama'}</button>}
        </div>
      </div>
      {editando && <p className="pp-met-ayuda">Toca un nivel o un factor para cambiarlo, o usa «＋» para agregar. Cada cambio se guarda solo y lo ve todo el que entra a esta pestaña.</p>}
      {!diag.length && <p className="pp-vacio">Aún no hay diagrama guardado.{esAdmin ? ' Usa «Editar diagrama» para armarlo.' : ''}</p>}
      <div className="pp-cascada">
        {diag.map((v, i) => {
          const fin = i === diag.length - 1
          return [
            <div key={'n' + i} className={'pp-nodo' + (fin ? ' fin' : '')} {...rb} onClick={() => abrir(i)} onKeyDown={tecla(() => abrir(i))}>
              <span className="eti">Nivel {i + 1}</span><h3>{v.titulo}</h3></div>,
            <div key={'e' + i} className="pp-entra" aria-hidden="true">{FLECHA}</div>,
            <ul key={'f' + i} className="pp-factores" aria-label={`Factores que mueven: ${v.titulo}`}>
              {v.factores.map((f, j) => (
                <li key={j} className={f.k} {...rb} onClick={() => abrir(i, j)} onKeyDown={tecla(() => abrir(i, j))}><b>{f.t}</b>{f.d && <small>{f.d}</small>}</li>
              ))}
              {editando && <li className="nuevo" role="button" tabIndex={0} onClick={() => abrir(i, -1)} onKeyDown={tecla(() => abrir(i, -1))}><b>＋ Agregar factor</b></li>}
            </ul>,
            fin ? null : <div key={'b' + i}>{BAJA}</div>,
          ]
        })}
        {editando && <button type="button" className="pp-agrega-nivel" onClick={() => { const D = [...diag, { titulo: 'Nuevo nivel', factores: [] }]; void guardar(D); setForm({ t: 'Nuevo nivel', d: '', k: 'e', n: D.length - 1 }); setArmado(false); setObj({ n: D.length - 1 }) }}>＋ Agregar nivel</button>}
      </div>
      <dialog ref={dlg} className="pp-dlg" aria-labelledby="pp-dlg-tit" onClose={() => setObj(null)}>
        <form onSubmit={(e) => { e.preventDefault(); aplicar(false) }}>
          <h3 id="pp-dlg-tit">{esF ? (nuevoF ? 'Agregar factor' : 'Cambiar factor') : `Cambiar nivel ${(obj?.n ?? 0) + 1}`}</h3>
          <label>Nombre<input required maxLength={80} autoComplete="off" value={form.t} onChange={(e) => setForm({ ...form, t: e.target.value })} /></label>
          {esF && <>
            <label>Detalle (opcional)<input maxLength={120} autoComplete="off" value={form.d} onChange={(e) => setForm({ ...form, d: e.target.value })} /></label>
            <label>Tipo<select value={form.k} onChange={(e) => setForm({ ...form, k: e.target.value as Tipo })}>
              <option value="e">e · Externo, no depende de nosotros</option><option value="p">p · Propio, depende de nosotros</option><option value="l">Local de cada sede</option></select></label>
            <label>Nivel<select value={form.n} onChange={(e) => setForm({ ...form, n: Number(e.target.value) })}>
              {diag.map((v, i) => <option key={i} value={i}>Nivel {i + 1} · {v.titulo}</option>)}</select></label>
          </>}
          <div className="pp-acciones">
            {!(esF && nuevoF) && !(!esF && diag.length < 2) && (
              <button type="button" className={'peligro' + (armado ? ' armado' : '')} onClick={() => armado ? aplicar(true) : setArmado(true)}>
                {armado ? (esF ? '¿Seguro? Eliminar' : '¿Seguro? Se borra con sus factores') : (esF ? 'Eliminar factor' : 'Eliminar nivel')}</button>
            )}
            <span />
            <button type="button" onClick={() => setObj(null)}>Cancelar</button>
            <button type="submit" className="primario">Guardar</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}

// ───────────────────────── Página ─────────────────────────
type Pest = 'metodologia' | 'ppto' | 'cascada'
export default function Presupuesto() {
  const { cat } = useCatalogo()
  const [pest, setPest] = useState<Pest>(() => { try { const v = localStorage.getItem('ppto-sis-pest'); return v === 'metodologia' || v === 'cascada' ? v : 'ppto' } catch { return 'ppto' } })
  const [base, setBase] = useState<DatosResumen | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { try { localStorage.setItem('ppto-sis-pest', pest) } catch { /* sin almacenamiento */ } }, [pest])
  useEffect(() => {
    let vivo = true
    cargarDatosResumen().then((d) => { if (vivo) setBase(d) }, (e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [])
  const b = useMemo(() => base && cat ? calcularBase(base.hojas, base.hist, base.meses, cat.sedes, cat.marcas, false) : null, [base, cat])
  // cada usuario ve solo lo que le corresponde (sus sedes, marcas y negocios); administración y gerencia ven toda la empresa
  const perm = usePermisos()
  const { esGerente } = useSesion()
  const propio = perm.listo && !esGerente && !(perm.esAdmin && !perm.previa)
  const cas = useMemo(() => b ? calcularCascada(b) : null, [b])
  const datos = useMemo(() => {
    if (!cas || !perm.listo) return null
    if (!propio) return armarDatos(cas.tradicional)
    const LIN: Record<string, string> = { unidades: 'unidades', ife: 'ife', posv: 'posventa', semi: 'seminuevos', lub: 'lubricantes' }
    return armarDatos(cas.tradicional.filter((t) => {
      const l = LIN[t.negocio], sd = t.sedeHoja ?? '*'; if (!l) return false
      if (t.negocio === 'lub') return perm.ver('lubricantes', '*', 'total')
      if (t.negocio === 'semi') return perm.ver('seminuevos', sd, '*')
      return perm.ver(l, sd, t.marca ?? '*') || perm.ver(l, sd, '*')
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cas, perm.listo, propio, perm.verComo?.id])
  // resultado del ejercicio: solo para toda la empresa
  const emp = useMemo(() => ({ ron: cas?.niveles.ron ?? null, rej: cas?.niveles.rej ?? null, hayEst: !!cas?.hayEst }), [cas])

  return (
    <div className="pp">
      <header className="pp-hero">
        <div className="pp-top">
          <h1>{propio ? 'Tu presupuesto 2027' : 'Presupuesto 2027 por sede'}</h1><span className="pp-moneda">US$ sin IGV</span><small>Año completo · cifras en vivo del sistema</small>
          <nav className="pp-tabs" aria-label="Vistas">
            <button type="button" aria-current={pest === 'metodologia' ? 'page' : undefined} onClick={() => setPest('metodologia')}>Metodología</button>
            <button type="button" aria-current={pest === 'ppto' ? 'page' : undefined} onClick={() => setPest('ppto')}>PPTO 2027</button>
            {perm.listo && !propio && <button type="button" aria-current={pest === 'cascada' ? 'page' : undefined} onClick={() => setPest('cascada')}>Cascada</button>}
          </nav>
        </div>
      </header>
      {pest === 'metodologia' ? <Metodologia /> : pest === 'cascada' && perm.listo && !propio ? <CascadaVista b={b} /> : <PorSede datos={datos} error={error} emp={emp} propio={propio} />}
    </div>
  )
}
