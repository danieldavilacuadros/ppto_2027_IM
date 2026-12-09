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
interface Grupo { id: string; titulo: string; sub?: string; nivel: 0 | 1 | 2; items: { sede: string; marca: string; cols: Col[] }[]; gs: number }

const F0 = FORMATOS[0]
const leer = (k: string, d: string) => { try { return localStorage.getItem(k) || d } catch { return d } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }
const tit = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()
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
  useEffect(() => { guardar('ppto-rat-modo', modo); guardar('ppto-rat-unid', unid); guardar('ppto-rat-ife', ife ? 'int' : 'ind'); if (sedeSel) guardar('ppto-rat-sede', sedeSel) }, [modo, unid, ife, sedeSel])
  useEffect(() => {
    let vivo = true
    cargarDatosResumen().then((d) => { if (vivo) setBase(d) }, (e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [])

  const propio = perm.listo && !esGerente && !(perm.esAdmin && !perm.previa)
  const b = useMemo(() => base && cat ? calcularBase(base.hojas, base.hist, base.meses, cat.sedes, cat.marcas, ife) : null, [base, cat, ife])
  // sede × marca que la persona puede ver, con sus gastos de sede repartidos (solo si ve el consolidado de la sede)
  const filas = useMemo(() => {
    if (!b || !perm.listo) return []
    const gsDe = new Map<string, number>()
    b.piezas.filter((p: Pieza) => p.negocio === 'unidades').forEach((p) => {
      const k = `${p.sede}|${p.marca}`; gsDe.set(k, (gsDe.get(k) ?? 0) + (Number(p.gs?.[12]) || 0))
    })
    return b.u001.filter((x) => !propio || perm.ver('unidades', x.sede, x.marca))
      .map((x) => ({ ...x, gs: propio && !perm.ver('unidades', x.sede, '*') ? 0 : gsDe.get(`${x.sede}|${x.marca}`) ?? 0 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, perm.listo, propio, perm.verComo?.id])

  const ORDEN = ['AREQUIPA', 'CUSCO', 'ICA', 'JULIACA', 'TRUJILLO', 'PIURA']
  const sedes = [...new Set(filas.map((x) => x.sede))].sort((a, c) => (ORDEN.indexOf(a) + 1 || 99) - (ORDEN.indexOf(c) + 1 || 99))
  const sedeOk = sedes.includes(sedeSel) ? sedeSel : sedes[0] ?? ''
  const ordM = cat?.marcas ?? []
  const marcasDe = (xs: typeof filas) => [...new Set(xs.map((x) => x.marca))].sort((a, c) => ordM.indexOf(a) - ordM.indexOf(c))
  const grupo = (id: string, titulo: string, xs: typeof filas, nivel: Grupo['nivel'], sub?: string): Grupo => ({ id, titulo, sub, nivel, items: xs, gs: xs.reduce((a, x) => a + x.gs, 0) })

  const grupos: Grupo[] = useMemo(() => {
    if (!filas.length) return []
    const g: Grupo[] = []
    if (modo === 'sede') {
      sedes.forEach((s) => {
        const xs = filas.filter((x) => x.sede === s)
        g.push(grupo('s|' + s, tit(s), xs, 1))
        if (abiertas.includes(s)) marcasDe(xs).forEach((m) => g.push(grupo(`m|${s}|${m}`, m, xs.filter((x) => x.marca === m), 2, tit(s))))
      })
      g.push(grupo('t', 'Total', filas, 0, sedes.length > 1 ? `${sedes.length} sedes` : undefined))
    } else if (modo === 'marcasSede') {
      const xs = filas.filter((x) => x.sede === sedeOk)
      marcasDe(xs).forEach((m) => g.push(grupo('m|' + m, m, xs.filter((x) => x.marca === m), 1)))
      g.push(grupo('t', 'Total ' + tit(sedeOk), xs, 0))
    } else {
      marcasDe(filas).forEach((m) => { const xs = filas.filter((x) => x.marca === m); g.push(grupo('m|' + m, m, xs, 1, `${xs.length} sede${xs.length === 1 ? '' : 's'}`)) })
      g.push(grupo('t', 'Total', filas, 0))
    }
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, modo, sedeOk, abiertas.join(',')])

  // filas de la hoja (sin las de «% sobre la venta») + gastos de sede y RO
  const rows: Fila[] = useMemo(() => [
    ...(F0.filas('marca') as Fila[]).filter((f) => f[2] !== 'p' && f[2] !== 'po'),
    ['', 'Después de la marca', 'sec'],
    ['_gs', 'Gastos de la sede (reparto por facturación)', 'c', undefined, null, { ind: 1 }],
    ['_ro', 'Resultado operativo (RO)', 's', undefined, null, { cls: 'mc' }],
  ], [])
  const suma = (g: Grupo, id: string) => {
    if (id === '_gs') return g.gs
    if (id === '_ro') return g.items.reduce((a, x) => a + (Number(x.cols[12].mc) || 0), 0) + g.gs
    return g.items.reduce((a, x) => a + (Number(x.cols[12][id]) || 0), 0)
  }
  const ratio = (g: Grupo, f: Fila) => {
    const [id, , , , , ex = {}] = f, v = suma(g, id)
    if (ex.int || ex.dec || ex.pct) return { v, txt: ex.pct ? '' : nf0.format(v), r: null as number | null }
    const venta = suma(g, 'venta'), u = suma(g, 'u')
    if (unid === 'usd') return { v, txt: Math.abs(v) < 0.5 ? '–' : paren(v, nf0.format(Math.abs(v))), r: venta ? v / venta : null }
    if (unid === 'xu') { const x = u ? v / u : 0; return { v, txt: Math.abs(x) < 0.5 ? '–' : paren(x, nf0.format(Math.abs(x))), r: venta ? v / venta : null } }
    const r = venta ? v / venta : 0
    return { v, txt: Math.abs(r) < 0.00005 ? '–' : paren(r, nf1.format(Math.abs(r) * 100) + '%'), r }
  }
  const total = grupos.find((g) => g.id === 't')
  const color = (f: Fila, g: Grupo, r: number | null) => {
    if (!semaforo || r == null || !total || g.id === 't' || f[0] === 'venta') return ''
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
        <h1>Ratios 2027 · Unidades</h1>
        <p className="muted">Cada partida de la hoja de carga como % de la venta de unidades del año, para comparar sedes y marcas. Mismas filas, agrupaciones y totales que la hoja; solo valores anuales.</p>
      </div></div>
      <div className="ptool">
        <div className="ctx"><span>Comparar</span>{seg(modo, setModo, [['sede', 'Por sede'], ['marcasSede', 'Marcas de una sede'], ['marca', 'Marca consolidada']], 'modo')}</div>
        {modo === 'marcasSede' && sedes.length > 0 && (
          <label className="ctx">Sede
            <select className="cin borde" value={sedeOk} onChange={(e) => setSedeSel(e.target.value)}>{sedes.map((s) => <option key={s} value={s}>{tit(s)}</option>)}</select></label>)}
        <div className="ctx"><span>Mostrar</span>{seg(unid, setUnid, [['pct', '% de la venta'], ['usd', 'US$'], ['xu', 'US$ por unidad']], 'unid')}</div>
        <div className="ctx"><span>IF&amp;E</span>{seg(ife ? 'int' : 'ind', (x) => setIfe(x === 'int'), [['ind', 'Independiente'], ['int', 'Integrado']], 'ife')}</div>
      </div>
      {error ? <p className="aviso err">No se pudo cargar: {error}</p> : !b || !perm.listo ? <p className="muted">Calculando los ratios…</p> : !grupos.length ? (
        <div className="card"><p className="muted">No tienes hojas de Unidades asignadas.</p></div>
      ) : (
        <>
          <div className="barra-hoja">
            <label className="rt-sem"><input type="checkbox" checked={semaforo} onChange={(e) => setSemaforo(e.target.checked)} /> Semáforo frente al total <span className="rt-ley"><i className="rt-b2" /> mejor <i className="rt-m2" /> peor</span></label>
            {modo === 'sede' && <span className="muted small">Haz clic en el nombre de una sede para ver sus marcas al lado.</span>}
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
                    {modo === 'sede' && g.nivel === 1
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
                    <tr key={i} className={cls} data-l={id === '_ro' ? 1 : F0.nivel(f)}>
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
          <p className="muted small">Base: venta de unidades del año de cada columna. Los costos y gastos van entre paréntesis. Pasa el mouse sobre una celda para ver el monto en US$. «Gastos de la sede» es el reparto del consolidado de cada sede entre sus marcas por facturación de vehículos (criterio provisional){propio ? '; solo aparece si ves el consolidado de tu sede' : ''}. El semáforo compara cada ratio con la columna Total: verde si es mejor (más margen o menos gasto), rojo si es peor.</p>
        </>
      )}
    </section>
  )
}
