import { useMemo, useState } from 'react'
import type { Base, Serie } from '../resumen/motor'
import { calcularCascada, cuadroNegocios, type Cascada, type FilaC, type Tradicional } from '../resumen/cascada'
import './cascada.css'

type Vista = 'cuadro' | 'sede' | 'negocio' | 'tradicional'
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const n0 = (v: number) => { if (!isFinite(v) || Math.abs(v) < 0.5) return '–'; const s = Math.abs(Math.round(v)).toLocaleString('en-US'); return v < 0 ? `(${s})` : s }
const pc = (a: number, b: number) => b ? (a / b * 100).toFixed(1) + ' %' : '–'

/** Cascada de costos: por sede, por negocio y tradicional; las tres llegan al mismo RON. */
export default function CascadaVista({ b }: { b: Base | null }) {
  const [vista, setVista] = useState<Vista>(() => { try { return (localStorage.getItem('ppto-cascada') as Vista) || 'sede' } catch { return 'sede' } })
  const [meses, setMeses] = useState(false)
  const c = useMemo(() => b ? calcularCascada(b) : null, [b])
  if (!c) return <p className="muted pp-vacio">Calculando…</p>
  const elegir = (v: Vista) => { setVista(v); try { localStorage.setItem('ppto-cascada', v) } catch { /* nada */ } }
  const N = c.niveles
  const dif = Math.max(Math.abs(c.cuadre.sede - c.cuadre.negocio), Math.abs(c.cuadre.sede - c.cuadre.tradicional))
  const pasos: [string, string, string, number, string][] = [
    ['mb', 'Margen bruto final', 'MB 3 de todos los negocios', N.mb[12], ''],
    ['gn', 'Gastos de los negocios', 'Todos los gastos que no son generales', N.gastos[12], ''],
    ['mc', 'Margen de contribución', 'MC de todos los negocios', N.mc[12], ''],
    ['gg', 'Gastos generales', 'FU-003 · se reparten por facturación', N.gg[12], '']]

  return (
    <section className="cas">
      <div className="cas-esc">
        {pasos.map(([k, t, e, v]) => <div key={k} className={'cas-paso p-' + k}><small>{t}</small><b>{n0(v)}</b><em>{e}</em></div>)}
        <div className="cas-paso ron"><small>RON</small><b>{n0(N.ron[12])}</b><em>Resultado operativo neto</em><span>Resultado del ejercicio {n0(N.rej[12])}</span></div>
      </div>
      {!c.hayEst && <p className="aviso">FU-003 aún no tiene montos: los gastos generales van en cero y el RON es igual al MC.</p>}

      <div className="cas-bar">
        <nav className="cas-tabs" aria-label="Vista de la cascada">
          <button type="button" aria-pressed={vista === 'cuadro'} onClick={() => elegir('cuadro')}>Cuadro por negocio</button>
          <button type="button" aria-pressed={vista === 'sede'} onClick={() => elegir('sede')}>Por sede</button>
          <button type="button" aria-pressed={vista === 'negocio'} onClick={() => elegir('negocio')}>Por negocio</button>
          <button type="button" aria-pressed={vista === 'tradicional'} onClick={() => elegir('tradicional')}>Por operación</button>
        </nav>
        {(vista === 'sede' || vista === 'negocio') && <label className="cas-chk"><input type="checkbox" checked={meses} onChange={(e) => setMeses(e.target.checked)} /> Ver meses</label>}
        <span className={'cas-cuadre' + (dif > 1 ? ' malo' : '')} title={`Por sede ${n0(c.cuadre.sede)} · por negocio ${n0(c.cuadre.negocio)} · tradicional ${n0(c.cuadre.tradicional)}`}>
          {dif > 1 ? `Las vistas no cuadran: diferencia ${n0(dif)}` : `Las tres vistas llegan al mismo RON: ${n0(c.cuadre.sede)}`}</span>
      </div>

      {vista === 'cuadro' ? <CuadroNegocio c={c} /> : vista === 'tradicional' ? <TablaTradicional filas={c.tradicional} part={N.part} ir={N.ir} rej={N.rej} />
        : <TablaCascada filas={vista === 'sede' ? c.porSede : c.porNegocio} meses={meses} />}

      <p className="muted small">
        Estructura: Volumen → Facturación → MB final (MB 3) → (−) gastos de los negocios = <b>Margen de contribución (MC)</b> → (−) <b>gastos generales</b> (FU-003) = <b>RON</b> → participación 8 % e IR 29.5 % = resultado del ejercicio.
        El MC lleva todos los gastos que no son generales: directos, de la línea en la sede, la sede integral (alquiler, depreciación…), los gastos nacionales del negocio, provisiones y el área de marketing.
        Los gastos generales se reparten por facturación a todas las líneas, marcas y sedes, mes a mes. El área de marketing (marketing general) se reparte por facturación entre Unidades, IF&E y Posventa.
        La participación y el IR se calculan para la empresa; por negocio, el resultado del ejercicio usa la tasa efectiva de la empresa (resultado ÷ RON), solo como referencia.
        {vista === 'cuadro' && ' El IF&E del Canal Corporativo va en la columna IF&E (volumen = créditos, seguros y fondos).'}
        {vista === 'tradicional' && ' Cada operación es una marca, o Repuestos/Taller/PyP por marca.'}</p>
    </section>
  )
}

function TablaCascada({ filas, meses }: { filas: FilaC[]; meses: boolean }) {
  return (
    <div className="sheet-wrap"><table className="sheet cas-t">
      <thead><tr><th className="c-rub">Concepto</th>{meses && MESES.map((m) => <th key={m}>{m}</th>)}<th className="c-yr">2027</th><th>% fact.</th></tr></thead>
      <tbody>{filas.map((f) => f.tipo === 'sec'
        ? <tr key={f.id} className="cas-sec"><td className="c-rub" colSpan={1}>{f.nombre}</td><td colSpan={(meses ? 13 : 1) + 1} /></tr>
        : <tr key={f.id} className={'cas-' + f.tipo}>
            <td className="c-rub">{f.nombre}</td>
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
    const F = tot(fs, 'fact'), M = tot(fs, 'mc'), R = tot(fs, 'ron')
    return <tr key={k} className={cls}><td className="c-rub">{nombre}</td><td>{n0(F)}</td><td>{n0(tot(fs, 'mb'))}</td><td>{n0(tot(fs, 'gastos'))}</td><td>{n0(M)}</td>
      <td className={M < 0 ? 'malo' : 'muted'}>{pc(M, F)}</td><td>{n0(tot(fs, 'gg'))}</td><td className="c-yr">{n0(R)}</td><td className={R < 0 ? 'malo' : 'muted'}>{pc(R, F)}</td></tr>
  }
  return (
    <div className="sheet-wrap"><table className="sheet cas-t">
      <thead><tr><th className="c-rub">Operación</th><th>Facturación</th><th>MB final</th><th>Gastos del negocio</th><th>MC</th><th>% fact.</th><th>Gastos generales</th><th className="c-yr">RON</th><th>% fact.</th></tr></thead>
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
  const R: [string, keyof typeof global, boolean][] = [['Volumen', 'vol', false], ['Facturación', 'fact', false], ['MB Final', 'mb', true], ['Margen de contribución', 'mc', true], ['Gastos generales', 'gg', true], ['RON', 'ron', true], ['Resultado del ejercicio', 'rej', true]]
  return (
    <div className="sheet-wrap"><table className="sheet cas-t cas-cuadro">
      <thead><tr><th className="c-rub">2027</th>{cols.map((x) => <th key={x.id} colSpan={2} className={x.id === 'global' ? 'c-yr' : ''}>{x.nombre}</th>)}</tr></thead>
      <tbody>{R.map(([n, k, p]) => (
        <tr key={k} className={k === 'mc' || k === 'rej' ? 'cas-total' : k === 'ron' ? 'cas-sub' : k === 'gg' ? 'cas-gasto' : 'cas-op'}>
          <td className="c-rub">{n}</td>
          {cols.map((x) => { const v = x[k] as number; return [
            <td key={x.id} className={x.id === 'global' ? 'c-yr' : ''}>{n0(v)}</td>,
            <td key={x.id + 'p'} className={'muted' + (p && v < 0 ? ' malo' : '')}>{p ? pc(v, x.fact) : ''}</td>] })}
        </tr>))}</tbody>
    </table></div>
  )
}
