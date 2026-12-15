import { useEffect, useMemo, useState } from 'react'
import { useCatalogo } from '../lib/catalogo'
import { usePermisos } from '../lib/permisos'
import { useSesion } from '../lib/sesion'
import { calcularBase, type Pieza } from '../resumen/motor'
import { cargarDatosResumen, type DatosResumen } from '../resumen/cargar'
import { FORMATOS, type Col, type Fila } from '../formatos/registro'

/** Ratios: las filas de la hoja de carga convertidas en % de la facturación (año 2027), comparando sedes y marcas. */
type Modo = 'sede' | 'marcasSede' | 'marca'
type Unid = 'pct' | 'usd' | 'xu'
type NegR = 'unid' | 'posv' | 'ife' | 'semi' | 'lub'
interface Item { sede: string; marca: string | null; sub?: string; cols: Col[]; ex: Record<string, number> }
interface Grupo { id: string; titulo: string; sub?: string; nivel: 0 | 1 | 2; items: Item[] }
const F = (id: string) => FORMATOS.find((f) => f.id === id)!
/** cada negocio: su hoja, la base de los % y las filas extra que no están en la hoja */
const NEGS: Record<NegR, { nombre: string; fmt: string; hoja: string; base: string; baseTxt: string; vol: string; volTxt: string; linea: string; marcas: boolean; extra: Fila[] }> = {
  unid: { nombre: 'Unidades', fmt: 'FU-001', hoja: 'marca', base: 'venta', baseTxt: 'venta de unidades', vol: 'u', volTxt: 'unidad', linea: 'unidades', marcas: true,
    extra: [['', 'Después de la marca', 'sec'], ['_gs', 'Gastos de la sede (reparto por facturación)', 'c', undefined, null, { ind: 1 }], ['_ro', 'Margen de contribución (MC) con gastos de sede', 's', undefined, null, { cls: 'mc' }]] },
  posv: { nombre: 'Posventa', fmt: 'FU-002', hoja: 'rep', base: 'fact', baseTxt: 'facturación', vol: 'pasos', volTxt: 'paso', linea: 'posventa', marcas: true, extra: [] },
  ife: { nombre: 'IF&E', fmt: 'FU-001-A', hoja: 'marca', base: '_ing', baseTxt: 'ingresos de IF&E (intermediación + venta de equipamiento)', vol: 'u', volTxt: 'unidad', linea: 'ife', marcas: true,
    extra: [['', 'Gastos de IF&E', 'sec'], ['_ing', 'Ingresos de IF&E (base)', 'c', undefined, null, { ind: 1 }], ['_carga', 'Gastos de IF&E de la sede y de línea (reparto por margen)', 'c', undefined, null, { ind: 1 }], ['_mcife', 'Margen de contribución IF&E (MC)', 's', undefined, null, { cls: 'mc' }]] },
  semi: { nombre: 'Seminuevos', fmt: 'FU-004-S', hoja: 'sede', base: 'fact', baseTxt: 'facturación', vol: 'u', volTxt: 'unidad', linea: 'seminuevos', marcas: false, extra: [] },
  lub: { nombre: 'Lubricantes', fmt: 'FU-006-L', hoja: 'total', base: 'fact', baseTxt: 'facturación bruta', vol: 'barr', volTxt: 'barril', linea: 'lubricantes', marcas: false, extra: [] },
}
const SUBS: [string, string][] = [['', 'Todos'], ['rep', 'Repuestos'], ['taller', 'Taller'], ['pyp', 'PyP']]
const leer = (k: string, d: string) => { try { return localStorage.getItem(k) || d } catch { return d } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }
const tit = (s: string) => s === 'NACIONAL' ? 'Nacional' : s.charAt(0) + s.slice(1).toLowerCase()
const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const paren = (v: number, txt: string) => (v < 0 ? `(${txt})` : txt)

export default function Ratios() {
  const { cat } = useCatalogo()
  const perm = usePermisos()
  const { esGerente } = useSesion()
  const [base, setBase] = useState<DatosResumen | null>(null)
  const [error, setError] = useState('')
  const [modo, setModo] = useState<Modo>(() => leer('ppto-rat-modo', 'sede') as Modo)
  const [unid, setUnid] = useState<Unid>(() => leer('ppto-rat-unid', 'pct') as Unid)
  const [sedeSel, setSedeSel] = useState(() => leer('ppto-rat-sede', ''))
  const [ife, setIfe] = useState(() => leer('ppto-rat-ife', 'ind') === 'int')
  const [nivel, setNivel] = useState<'1' | '2' | '3'>('3')
  const [abiertas, setAbiertas] = useState<string[]>([])
  const [semaforo, setSemaforo] = useState(true)
  const [neg, setNeg] = useState<NegR>(() => leer('ppto-rat-neg', 'unid') as NegR)
  const [sub, setSub] = useState('')
  const N = NEGS[neg] ?? NEGS.unid, FM = F(N.fmt)
  useEffect(() => { guardar('ppto-rat-neg', neg); setAbiertas([]) }, [neg])
  useEffect(() => { guardar('ppto-rat-modo', modo); guardar('ppto-rat-unid', unid); guardar('ppto-rat-ife', ife ? 'int' : 'ind'); if (sedeSel) guardar('ppto-rat-sede', sedeSel) }, [modo, unid, ife, sedeSel])
  useEffect(() => {
    let vivo = true
    cargarDatosResumen().then((d) => { if (vivo) setBase(d) }, (e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [])

  const propio = perm.listo && !esGerente && !(perm.esAdmin && !perm.previa)
  // el check IF&E solo aplica a Unidades; los demás negocios se miden como en el Resumen (IF&E independiente)
  const ifeEf = ife && neg === 'unid'
  const b = useMemo(() => base && cat ? calcularBase(base.hojas, base.hist, base.meses, cat.sedes, cat.marcas, ifeEf) : null, [base, cat, ifeEf])
  // sede × marca que la persona puede ver, con sus gastos de sede repartidos (solo si ve el consolidado de la sede)
  const filas = useMemo<Item[]>(() => {
    if (!b || !perm.listo) return []
    const ve = (sd: string | null, m: string | null) => !propio || (neg === 'lub' ? perm.ver('lubricantes', '*', 'total')
      : neg === 'semi' ? perm.ver('seminuevos', sd ?? '*', '*') : perm.ver(N.linea, sd ?? '*', m ?? '*') || perm.ver(N.linea, sd ?? '*', '*'))
    const consol = (sd: string) => !propio || perm.ver(N.linea, sd, '*')
    if (neg === 'unid') {
      const gsDe = new Map<string, number>()
      b.piezas.filter((p: Pieza) => p.negocio === 'unidades').forEach((p) => {
        const k = `${p.sede}|${p.marca}`; gsDe.set(k, (gsDe.get(k) ?? 0) + (Number(p.gs?.[12]) || 0))
      })
      return b.u001.filter((x) => ve(x.sede, x.marca)).map((x) => ({ ...x, ex: { _gs: consol(x.sede) ? gsDe.get(`${x.sede}|${x.marca}`) ?? 0 : 0 } }))
    }
    if (neg === 'ife' && b.piezas.some((p) => p.negocio === 'ife')) {
      // gastos de IF&E de la sede y de línea: los mismos que usa el Resumen (MC − MB de cada marca), incluidas las marcas sin hoja de IF&E
      const carga = new Map<string, number>()
      b.piezas.filter((p) => p.negocio === 'ife').forEach((p) => carga.set(`${p.sede}|${p.marca}`, (Number(p.mc?.[12]) || 0) - (Number(p.mb?.[12]) || 0)))
      const conHoja = new Set(b.rat.ife.map((x) => `${x.sede}|${x.marca}`))
      const vacias = [...carga.keys()].filter((k) => !conHoja.has(k)).map((k) => ({ sede: k.split('|')[0], marca: k.split('|')[1], cols: Array.from({ length: 14 }, () => ({})) as Col[] }))
      return [...b.rat.ife, ...vacias].filter((x) => ve(x.sede, x.marca))
        .map((x) => ({ sede: x.sede ?? 'NACIONAL', marca: x.marca, cols: x.cols, ex: { _carga: consol(x.sede ?? '*') ? carga.get(`${x.sede}|${x.marca}`) ?? 0 : 0 } as Record<string, number> }))
    }
    return b.rat[neg].filter((x) => ve(x.sede, x.marca) && (neg !== 'posv' || !sub || x.sub === sub))
      .map((x) => ({ sede: x.sede ?? 'NACIONAL', marca: x.marca, sub: x.sub, cols: x.cols,
        ex: (neg === 'ife' ? { _carga: consol(x.sede ?? '*') ? x.ex?._carga ?? 0 : 0 } : {}) as Record<string, number> }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, perm.listo, propio, perm.verComo?.id, neg, sub])

  const ORDEN = ['AREQUIPA', 'CUSCO', 'ICA', 'JULIACA', 'TRUJILLO', 'PIURA']
  const sedes = [...new Set(filas.map((x) => x.sede))].sort((a, c) => (ORDEN.indexOf(a) + 1 || 99) - (ORDEN.indexOf(c) + 1 || 99))
  const sedeOk = sedes.includes(sedeSel) ? sedeSel : sedes[0] ?? ''
  const ordM = cat?.marcas ?? []
  const marcasDe = (xs: Item[]) => [...new Set(xs.map((x) => x.marca).filter((m): m is string => !!m))].sort((a, c) => ordM.indexOf(a) - ordM.indexOf(c))
  const grupo = (id: string, titulo: string, xs: Item[], nivel: Grupo['nivel'], sub?: string): Grupo => ({ id, titulo, sub, nivel, items: xs })
  const modoOk: Modo = N.marcas ? modo : 'sede'

  const grupos: Grupo[] = useMemo(() => {
    if (!filas.length) return []
    const g: Grupo[] = []
    if (modoOk === 'sede') {
      sedes.forEach((s) => {
        const xs = filas.filter((x) => x.sede === s)
        g.push(grupo('s|' + s, tit(s), xs, 1))
        if (abiertas.includes(s)) marcasDe(xs).forEach((m) => g.push(grupo(`m|${s}|${m}`, m, xs.filter((x) => x.marca === m), 2, tit(s))))
      })
      g.push(grupo('t', 'Total', filas, 0, sedes.length > 1 ? `${sedes.length} sedes` : undefined))
    } else if (modoOk === 'marcasSede') {
      const xs = filas.filter((x) => x.sede === sedeOk)
      marcasDe(xs).forEach((m) => g.push(grupo('m|' + m, m, xs.filter((x) => x.marca === m), 1)))
      g.push(grupo('t', 'Total ' + tit(sedeOk), xs, 0))
    } else {
      marcasDe(filas).forEach((m) => { const xs = filas.filter((x) => x.marca === m); g.push(grupo('m|' + m, m, xs, 1, `${xs.length} sede${xs.length === 1 ? '' : 's'}`)) })
      g.push(grupo('t', 'Total', filas, 0))
    }
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, modoOk, sedeOk, abiertas.join(',')])

  // filas de la hoja (sin las de «% sobre la venta») + gastos de sede y RO
  const rows: Fila[] = useMemo(() => [
    ...(FM.filas(N.hoja) as Fila[]).filter((f) => f[2] !== 'p' && f[2] !== 'po'),
    ...N.extra,
  ], [FM, N])
  const val = (x: Item, id: string): number => {
    const c = x.cols[12] ?? {}
    if (id === '_ro') return (Number(c.mc) || 0) + (x.ex._gs ?? 0)
    if (id === '_ing') return (Number(c.IF) || 0) + (Number(c.eqp) || 0)
    if (id === '_mcife') return (Number(c.mb) || 0) + (x.ex._carga ?? 0)
    if (id.startsWith('_')) return x.ex[id] ?? 0
    return Number(c[id]) || 0
  }
  const suma = (g: Grupo, id: string) => g.items.reduce((a, x) => a + val(x, id), 0)
  const ratio = (g: Grupo, f: Fila) => {
    const [id, , , , , ex = {}] = f, v = suma(g, id)
    if (ex.int || ex.dec || ex.pct) return { v, txt: ex.pct ? '' : nf0.format(v), r: null as number | null }
    const venta = suma(g, N.base), u = suma(g, N.vol)
    if (unid === 'usd') return { v, txt: Math.abs(v) < 0.5 ? '–' : paren(v, nf0.format(Math.abs(v))), r: venta ? v / venta : null }
    if (unid === 'xu') { const x = u ? v / u : 0; return { v, txt: Math.abs(x) < 0.5 ? '–' : paren(x, nf0.format(Math.abs(x))), r: venta ? v / venta : null } }
    const r = venta ? v / venta : 0
    return { v, txt: Math.abs(r) < 0.00005 ? '–' : paren(r, nf1.format(Math.abs(r) * 100) + '%'), r }
  }
  const total = grupos.find((g) => g.id === 't')
  const color = (f: Fila, g: Grupo, r: number | null) => {
    if (!semaforo || r == null || !total || g.id === 't' || f[0] === N.base) return ''
    const t = ratio(total, f).r; if (t == null) return ''
    const d = r - t; if (Math.abs(d) < 0.001) return ''
    return d > 0 ? (Math.abs(d) > 0.005 ? 'rt-b2' : 'rt-b1') : (Math.abs(d) > 0.005 ? 'rt-m2' : 'rt-m1')
  }

  const seg = <T extends string>(v: T, set: (x: T) => void, ops: [T, string][], lab: string) => (
    <div className="seg lin" role="radiogroup" aria-label={lab}>{ops.map(([k, n]) => (
      <span key={k}><input type="radio" id={`rt-${lab}-${k}`} name={`rt-${lab}`} checked={v === k} onChange={() => set(k)} /><label htmlFor={`rt-${lab}-${k}`}>{n}</label></span>))}</div>
  )

  return (
    <section className="stack fmt rt">
      <div className="head"><div>
        <h1>Ratios 2027 · {N.nombre}</h1>
        <p className="muted">Cada partida de la hoja de carga como % de la {N.baseTxt} del año, para comparar sedes y marcas. Mismas filas, agrupaciones y totales que la hoja; solo valores anuales.</p>
      </div></div>
      <div className="ptool">
        <div className="ctx"><span>Negocio</span>{seg(neg, setNeg, (Object.keys(NEGS) as NegR[]).map((k) => [k, NEGS[k].nombre] as [NegR, string]), 'neg')}</div>
        {neg === 'posv' && <div className="ctx"><span>Subnegocio</span>{seg(sub, setSub, SUBS, 'sub')}</div>}
        {N.marcas && <div className="ctx"><span>Comparar</span>{seg(modo, setModo, [['sede', 'Por sede'], ['marcasSede', 'Marcas de una sede'], ['marca', 'Marca consolidada']], 'modo')}</div>}
        {modoOk === 'marcasSede' && sedes.length > 0 && (
          <label className="ctx">Sede
            <select className="cin borde" value={sedeOk} onChange={(e) => setSedeSel(e.target.value)}>{sedes.map((s) => <option key={s} value={s}>{tit(s)}</option>)}</select></label>)}
        <div className="ctx"><span>Mostrar</span>{seg(unid, setUnid, [['pct', '% de la facturación'], ['usd', 'US$'], ['xu', 'US$ por ' + N.volTxt]], 'unid')}</div>
        {neg === 'unid' && <div className="ctx"><span>IF&amp;E</span>{seg(ife ? 'int' : 'ind', (x) => setIfe(x === 'int'), [['ind', 'Independiente'], ['int', 'Integrado']], 'ife')}</div>}
      </div>
      {error ? <p className="aviso err">No se pudo cargar: {error}</p> : !b || !perm.listo ? <p className="muted">Calculando los ratios…</p> : !grupos.length ? (
        <div className="card"><p className="muted">No tienes hojas de {N.nombre} asignadas.</p></div>
      ) : (
        <>
          <div className="barra-hoja">
            <label className="rt-sem"><input type="checkbox" checked={semaforo} onChange={(e) => setSemaforo(e.target.checked)} /> Semáforo frente al total <span className="rt-ley"><i className="rt-b2" /> mejor <i className="rt-m2" /> peor</span></label>
            {modoOk === 'sede' && N.marcas && <span className="muted small">Haz clic en el nombre de una sede para ver sus marcas al lado.</span>}
            <div className="seg lvl" role="radiogroup" aria-label="Nivel de detalle">
              {([['3', 'Todas las filas'], ['2', 'Subtotales'], ['1', 'Totales']] as const).map(([v, n]) => (
                <span key={v}><input type="radio" id={'rlv' + v} name="rlvl" checked={nivel === v} onChange={() => setNivel(v)} /><label htmlFor={'rlv' + v}>{n}</label></span>))}
            </div>
          </div>
          <div className="sheet-wrap">
            <table className="sheet rt-t" data-lvl={nivel}>
              <thead><tr><th className="c-rub">Rubro</th>
                {grupos.map((g) => (
                  <th key={g.id} className={(g.id === 't' ? 'c-yr ' : '') + (g.nivel === 2 ? 'rt-hija' : '')}>
                    {modoOk === 'sede' && N.marcas && g.nivel === 1
                      ? <button type="button" className="rt-exp" onClick={() => setAbiertas((a) => a.includes(g.id.slice(2)) ? a.filter((x) => x !== g.id.slice(2)) : [...a, g.id.slice(2)])}
                          aria-expanded={abiertas.includes(g.id.slice(2))}>{abiertas.includes(g.id.slice(2)) ? '▾' : '▸'} {g.titulo}</button>
                      : g.titulo}
                    {g.sub && <small className="d-block">{g.sub}</small>}
                  </th>))}
              </tr></thead>
              <tbody>
                {rows.map((f, i) => {
                  const [id, lab, t, x, , ex = {}] = f
                  if (t === 'sec') return <tr key={i} className="sec" data-l="2"><td className="c-rub">{lab}</td><td colSpan={grupos.length} /></tr>
                  const cls = [t === 's' ? 'sub' : t === 'g' ? 'grp' : '', String(ex.cls ?? ''), ex.ind ? 'ind' + ex.ind : ''].join(' ')
                  return (
                    <tr key={i} className={cls} data-l={id.startsWith('_') ? 1 : FM.nivel(f)}>
                      <td className="c-rub"><div className="rub"><i>{x || ''}</i><span><em>{lab}</em></span></div></td>
                      {grupos.map((g) => { const r = ratio(g, f)
                        return <td key={g.id} className={[g.id === 't' ? 'c-yr' : '', g.nivel === 2 ? 'rt-hija' : '', r.v < -0.005 && t !== 's' ? 'neg' : '', color(f, g, r.r)].join(' ')}
                          title={`${g.titulo}${g.sub ? ' · ' + g.sub : ''}: US$ ${nf0.format(r.v)}`}>{r.txt}</td> })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="muted small">Base: {N.baseTxt} del año de cada columna. Los costos y gastos van entre paréntesis. Pasa el mouse sobre una celda para ver el monto en US$. «Gastos de la sede» es el reparto del consolidado de cada sede entre sus marcas por facturación de vehículos (criterio provisional){propio ? '; solo aparece si ves el consolidado de tu sede' : ''}. El semáforo compara cada ratio con la columna Total: verde si es mejor (más margen o menos gasto), rojo si es peor.</p>
        </>
      )}
    </section>
  )
}
