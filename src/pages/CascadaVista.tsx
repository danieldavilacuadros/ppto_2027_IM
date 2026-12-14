import { useMemo, useState } from 'react'
import type { Base, Serie } from '../resumen/motor'
import { calcularCascada, cuadroNegocios, type Cascada, type FilaC, type Tradicional } from '../resumen/cascada'
import './cascada.css'

type Vista = 'cuadro' | 'sede' | 'negocio' | 'tradicional'
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const n0 = (v: number) => { if (!isFinite(v) || Math.abs(v) < 0.5) return '–'; const s = Math.abs(Math.round(v)).toLocaleString('en-US'); return v < 0 ? `(${s})` : s }
const pc = (a: number, b: number) => b ? (a / b * 100).toFixed(1) + ' %' : '–'
const NIVEL: Record<string, string> = { '1': 'Operación', '2a': 'Línea en la sede', '2b': 'Sede integral', '3': 'Negocio', '4': 'Empresa', '5': 'Impuestos' }

/** Cascada de costos: por sede, por negocio y tradicional; las tres llegan al mismo RON. */
export default function CascadaVista({ b }: { b: Base | null }) {
  const [vista, setVista] = useState<Vista>(() => { try { return (localStorage.getItem('ppto-cascada') as Vista) || 'sede' } catch { return 'sede' } })
  const [meses, setMeses] = useState(false)
  const c = useMemo(() => b ? calcularCascada(b) : null, [b])
  if (!c) return <p className="muted pp-vacio">Calculando…</p>
  const elegir = (v: Vista) => { setVista(v); try { localStorage.setItem('ppto-cascada', v) } catch { /* nada */ } }
  const N = c.niveles
  const dif = Math.max(Math.abs(c.cuadre.sede - c.cuadre.negocio), Math.abs(c.cuadre.sede - c.cuadre.tradicional))
  const pasos: [string, string, number][] = [
    ['1', 'MC de las operaciones', N.c1[12]], ['2a', 'Gastos de las líneas en las sedes', N.c2a[12]], ['2b', 'Sede integral', N.c2b[12]],
    ['3', 'Gastos de los negocios y área de marketing', N.c3[12]], ['4', 'Gastos generales (FU-003)', N.c4[12]]]
  let acum = 0

  return (
    <section className="cas">
      <div className="cas-esc">
        {pasos.map(([k, t, v]) => { acum += v; return (
          <div key={k} className={'cas-paso n' + k}><small>Nivel {k} · {NIVEL[k]}</small><b>{n0(v)}</b><em>{t}</em><span>Queda {n0(acum)}</span></div>) })}
        <div className="cas-paso ron"><small>RON</small><b>{n0(N.ron[12])}</b><em>Resultado operativo neto</em><span>Resultado del ejercicio {n0(N.rej[12])}</span></div>
      </div>
      {!c.hayEst && <p className="aviso">FU-003 aún no tiene montos: el nivel 4 va en cero y el RON es el RO de la empresa.</p>}

      <div className="cas-bar">
        <nav className="cas-tabs" aria-label="Vista de la cascada">
          <button type="button" aria-pressed={vista === 'cuadro'} onClick={() => elegir('cuadro')}>Cuadro por negocio</button>
          <button type="button" aria-pressed={vista === 'sede'} onClick={() => elegir('sede')}>Cascada por sede</button>
          <button type="button" aria-pressed={vista === 'negocio'} onClick={() => elegir('negocio')}>Cascada por negocio</button>
          <button type="button" aria-pressed={vista === 'tradicional'} onClick={() => elegir('tradicional')}>Tradicional por operación</button>
        </nav>
        {(vista === 'sede' || vista === 'negocio') && <label className="cas-chk"><input type="checkbox" checked={meses} onChange={(e) => setMeses(e.target.checked)} /> Ver meses</label>}
        <span className={'cas-cuadre' + (dif > 1 ? ' malo' : '')} title={`Por sede ${n0(c.cuadre.sede)} · por negocio ${n0(c.cuadre.negocio)} · tradicional ${n0(c.cuadre.tradicional)}`}>
          {dif > 1 ? `Las vistas no cuadran: diferencia ${n0(dif)}` : `Las tres vistas llegan al mismo RON: ${n0(c.cuadre.sede)}`}</span>
      </div>

      {vista === 'cuadro' ? <CuadroNegocio c={c} /> : vista === 'tradicional' ? <TablaTradicional filas={c.tradicional} part={N.part} ir={N.ir} rej={N.rej} />
        : <TablaCascada filas={vista === 'sede' ? c.porSede : c.porNegocio} meses={meses} />}

      <p className="muted small">
        {vista === 'cuadro' && 'Esquema tradicional por negocio: RO = MC menos los gastos de la línea en la sede y su parte de la sede integral; RON = RO menos los gastos nacionales del negocio y su parte, por facturación, del área de marketing y de los gastos generales (FU-003). El resultado del ejercicio por negocio aplica la tasa efectiva de la empresa (resultado ÷ RON): la participación y el IR se calculan solo para la empresa. Canal Corporativo es la venta de vehículos (FU-005-C) y no participa de los gastos generales (FU-003), que se reparten entre los demás negocios; su IF&E va en las columnas de IF&E. El área de marketing (marketing general) no va a Corporativo, Seminuevos ni Lubricantes. IF&E va en dos columnas: Intermediación financiera (volumen = créditos, seguros y fondos) y Equipamiento (volumen = GPS, MOK y GLP; facturación = venta de equipos y accesorios; MB = venta menos costo); sus gastos se reparten entre ambas por facturación.'}
        {vista === 'sede' && 'Cada sede suma sus líneas (MC menos los gastos de la línea en la sede = RO de la línea), resta una sola vez la sede integral y llega al RO de la sede. Debajo, los gastos nacionales de cada negocio (nivel 3), el área de marketing y los gastos generales de FU-003 (nivel 4). Seminuevos, Canal Corporativo y Lubricantes son sedes propias.'}
        {vista === 'negocio' && 'Cada negocio suma el RO de su línea en cada sede y resta sus gastos nacionales (nivel 3): resultado del negocio. La sede integral sale aparte como «Gastos comunes de sedes». Mismo RON que la vista por sede.'}
        {vista === 'tradicional' && 'Vista contable: cada operación (marca, o Repuestos/Taller/PyP por marca) recibe su parte de cada nivel por facturación: los gastos de la línea en la sede, la sede integral, los gastos del negocio, el área de marketing y los gastos generales. La participación y el impuesto a la renta solo se calculan para la empresa: no se dividen.'}
        {' '}Mientras la sede integral y los gastos del negocio no estén cargados, esos niveles salen en cero.</p>
    </section>
  )
}

function TablaCascada({ filas, meses }: { filas: FilaC[]; meses: boolean }) {
  return (
    <div className="sheet-wrap"><table className="sheet cas-t">
      <thead><tr><th className="c-rub">Concepto</th><th>Nivel</th>{meses && MESES.map((m) => <th key={m}>{m}</th>)}<th className="c-yr">2027</th><th>% fact.</th></tr></thead>
      <tbody>{filas.map((f) => f.tipo === 'sec'
        ? <tr key={f.id} className="cas-sec"><td className="c-rub" colSpan={1}>{f.nombre}</td><td colSpan={(meses ? 13 : 1) + 2} /></tr>
        : <tr key={f.id} className={'cas-' + f.tipo}>
            <td className="c-rub">{f.nombre}</td><td className="cas-niv">{f.nivel ? f.nivel : ''}</td>
            {meses && f.v.slice(0, 12).map((v, i) => <td key={i}>{n0(v)}</td>)}
            <td className="c-yr">{n0(f.v[12])}</td><td className="muted">{f.fact ? pc(f.v[12], f.fact[12]) : ''}</td>
          </tr>)}</tbody>
    </table></div>
  )
}

function TablaTradicional({ filas, part, ir, rej }: { filas: Tradicional[]; part: Serie; ir: Serie; rej: Serie }) {
  const sedes = [...new Set(filas.map((f) => f.sede))]
  const tot = (fs: Tradicional[], k: keyof Tradicional) => fs.reduce((a, f) => a + (f[k] as Serie)[12], 0)
  const fila = (k: string, nombre: string, fs: Tradicional[], cls: string) => {
    const F = tot(fs, 'fact'), R = tot(fs, 'ron')
    return <tr key={k} className={cls}><td className="c-rub">{nombre}</td><td>{n0(F)}</td><td>{n0(tot(fs, 'c1'))}</td><td>{n0(tot(fs, 'c2a'))}</td><td>{n0(tot(fs, 'c2b'))}</td>
      <td>{n0(tot(fs, 'c3'))}</td><td>{n0(tot(fs, 'c4'))}</td><td className="c-yr">{n0(R)}</td><td className={R < 0 ? 'malo' : 'muted'}>{pc(R, F)}</td></tr>
  }
  return (
    <div className="sheet-wrap"><table className="sheet cas-t">
      <thead><tr><th className="c-rub">Operación</th><th>Facturación</th><th>1 · MC</th><th>2a · línea en sede</th><th>2b · sede integral</th><th>3 · negocio y marketing</th><th>4 · gastos generales</th><th className="c-yr">RON</th><th>% fact.</th></tr></thead>
      <tbody>
        {sedes.map((s) => { const fs = filas.filter((f) => f.sede === s); return [
          ...fs.map((f) => fila(f.id, f.nombre, [f], 'cas-op')),
          fila('st' + s, `Total ${s.charAt(0) + s.slice(1).toLowerCase()}`, fs, 'cas-sub')] })}
        {fila('tot', 'Total empresa', filas, 'cas-total')}
        <tr className="cas-gasto"><td className="c-rub">(−) Participación de trabajadores · 8 % (solo empresa)</td><td colSpan={6} /><td className="c-yr">{n0(part[12])}</td><td /></tr>
        <tr className="cas-gasto"><td className="c-rub">(−) Impuesto a la renta · 29.5 % (solo empresa)</td><td colSpan={6} /><td className="c-yr">{n0(ir[12])}</td><td /></tr>
        <tr className="cas-total"><td className="c-rub">Resultado del ejercicio</td><td colSpan={6} /><td className="c-yr">{n0(rej[12])}</td><td /></tr>
      </tbody>
    </table></div>
  )
}

function CuadroNegocio({ c }: { c: Cascada }) {
  const { filas, global } = cuadroNegocios(c)
  const cols = [...filas, global]
  const R: [string, keyof typeof global, boolean][] = [['Volumen', 'vol', false], ['Facturación', 'fact', false], ['MB Final', 'mb', true], ['MC Final', 'mc', true], ['RO', 'ro', true], ['RON', 'ron', true], ['Resultado del ejercicio', 'rej', true]]
  return (
    <div className="sheet-wrap"><table className="sheet cas-t cas-cuadro">
      <thead><tr><th className="c-rub">2027</th>{cols.map((x) => <th key={x.id} colSpan={2} className={x.id === 'global' ? 'c-yr' : ''}>{x.nombre}</th>)}</tr></thead>
      <tbody>{R.map(([n, k, p]) => (
        <tr key={k} className={k === 'ron' || k === 'rej' ? 'cas-total' : k === 'ro' || k === 'mc' ? 'cas-sub' : 'cas-op'}>
          <td className="c-rub">{n}</td>
          {cols.map((x) => { const v = x[k] as number; return [
            <td key={x.id} className={x.id === 'global' ? 'c-yr' : ''}>{n0(v)}</td>,
            <td key={x.id + 'p'} className={'muted' + (p && v < 0 ? ' malo' : '')}>{p ? pc(v, x.fact) : ''}</td>] })}
        </tr>))}</tbody>
    </table></div>
  )
}
