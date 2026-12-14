import { useCallback, useEffect, useMemo, useState } from 'react'
import { sb } from '../../lib/supabase'
import type { Catalogo } from '../../lib/catalogo'
import { FORMATOS } from '../../formatos/registro'
import type { useConfig } from './datos'

type Cfg = ReturnType<typeof useConfig>
const ANIO = 2027
interface HojaRow { formato: string; hoja: string; sede: string; alcance: string; actualizado_en: string; actualizado_por: string | null; finalizado: boolean; finalizado_en: string | null; finalizado_por: string | null }
interface LogRow { id: number; formato: string; hoja: string; sede: string; alcance: string; accion: 'finalizar' | 'reabrir'; perfil_id: string | null; en: string }
interface Item { k: string; formato: string; hoja: string; sede: string; alcance: string; resp: string[]; fila?: HojaRow }

/** Hojas que corresponden a cada acceso con «edita» (línea → formato y hojas). */
export function hojasDeAcceso(linea: string, sede: string, alcance: string): [string, string][] {
  if (alcance.startsWith('@')) return []
  const marca = sede !== '*' && alcance !== '*'
  switch (linea) {
    case 'unidades': return marca ? [['FU-001', 'marca']] : sede !== '*' ? [['FU-001', 'sede']] : []
    case 'ife': return marca ? [['FU-001-A', 'marca']] : sede !== '*' ? [['FU-001-A', 'sede']] : alcance === 'corp' ? [['FU-001-A', 'corp']] : alcance === 'linea' ? [['FU-001-A', 'linea']] : []
    case 'marketing': return marca ? [['FU-001-B', 'marca']] : alcance === 'total' ? [['FU-001-B', 'total']] : alcance === 'corp' ? [['FU-001-B', 'corp']] : []
    case 'posventa': return marca ? [['FU-002', 'rep'], ['FU-002', 'taller'], ['FU-002', 'pyp']] : sede !== '*' && alcance === '*' ? [['FU-002', 'sede']] : []
    case 'seminuevos': return sede !== '*' ? [['FU-004-S', 'sede']] : []
    case 'corporativo': return [['FU-005-C', 'total']]
    case 'sedeint': return sede !== '*' ? [['FU-007-S', 'sede']] : []
    case 'negocio': return alcance.startsWith('n-') ? [['FU-008-N', alcance]] : []
    case 'lubricantes': return [['FU-006-L', 'total']]
    case 'empresa': return alcance === 'conceptos' ? [['FU-003', 'conceptos']] : alcance.startsWith('a-') ? [['FU-003', 'area']] : []
    default: return []
  }
}
const CALCULADAS = new Set(['FU-003|total', 'FU-001-A|total'])
const fecha = (s?: string | null) => s ? new Date(s).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
const titulo = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

/** Avance de llenado: cada hoja que alguien debe llenar, si ya se editó y si está en versión final; y el log. */
export default function Avance({ cfg, cat }: { cfg: Cfg; cat: Catalogo }) {
  const [hojas, setHojas] = useState<HojaRow[] | null>(null)
  const [log, setLog] = useState<LogRow[]>([])
  const [err, setErr] = useState('')
  const [fFmt, setFFmt] = useState('')
  const [fEst, setFEst] = useState<'' | 'sin' | 'edit' | 'fin'>('')
  const [busca, setBusca] = useState('')

  const cargar = useCallback(async () => {
    const [h, l] = await Promise.all([
      sb().from('hojas').select('formato, hoja, sede, alcance, actualizado_en, actualizado_por, finalizado, finalizado_en, finalizado_por').eq('anio', ANIO).range(0, 4999),
      sb().from('hojas_log').select('*').eq('anio', ANIO).order('en', { ascending: false }).limit(300),
    ])
    if (h.error || l.error) setErr((h.error || l.error)!.message)
    setHojas((h.data ?? []) as HojaRow[]); setLog((l.data ?? []) as LogRow[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const nombre = (id?: string | null) => { if (!id) return ''; const p = cfg.perfiles.find((x) => x.id === id); return p?.nombre || p?.email || '—' }
  const areas = new Map(cat.lineas.find((l) => l.id === 'empresa')?.extras ?? [])
  const nomHoja = (f: string, h: string) => FORMATOS.find((x) => x.id === f)?.hojas.find((x) => x.id === h)?.nombre ?? h
  const donde = (it: { formato: string; hoja: string; sede: string; alcance: string }) => {
    const partes = [nomHoja(it.formato, it.hoja)]
    if (it.sede !== '*') partes.push(titulo(it.sede))
    if (it.alcance !== '*' && it.alcance !== it.hoja) partes.push(it.formato === 'FU-003' ? (areas.get(it.alcance) ?? it.alcance) : it.alcance)
    return partes.join(' · ')
  }

  const items = useMemo<Item[]>(() => {
    if (!hojas) return []
    const M = new Map<string, Item>()
    const key = (f: string, h: string, s: string, a: string) => `${f}|${h}|${s}|${a}`
    const activos = new Set(cfg.perfiles.filter((p) => p.activo).map((p) => p.id))
    cfg.accesos.filter((a) => a.puede_editar && activos.has(a.perfil_id)).forEach((a) => {
      if (a.linea === 'empresa' && a.alcance.startsWith('a-') && !areas.has(a.alcance)) return
      hojasDeAcceso(a.linea, a.sede, a.alcance).forEach(([f, h]) => {
        const k = key(f, h, a.sede, a.alcance)
        const it = M.get(k) ?? { k, formato: f, hoja: h, sede: a.sede, alcance: a.alcance, resp: [] }
        const n = nombre(a.perfil_id); if (!it.resp.includes(n)) it.resp.push(n)
        M.set(k, it)
      })
    })
    hojas.forEach((r) => {
      if (CALCULADAS.has(`${r.formato}|${r.hoja}`)) return
      if (r.formato === 'FU-003' && r.hoja === 'area' && !areas.has(r.alcance)) return
      const k = key(r.formato, r.hoja, r.sede, r.alcance)
      const it = M.get(k) ?? { k, formato: r.formato, hoja: r.hoja, sede: r.sede, alcance: r.alcance, resp: [] }
      it.fila = r; M.set(k, it)
    })
    const ordF = FORMATOS.map((f) => f.id), ordS = cat.sedes
    return [...M.values()].sort((a, b) => ordF.indexOf(a.formato as never) - ordF.indexOf(b.formato as never) || a.hoja.localeCompare(b.hoja)
      || (ordS.indexOf(a.sede) - ordS.indexOf(b.sede)) || a.alcance.localeCompare(b.alcance))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hojas, cfg.accesos, cfg.perfiles, cat])

  async function reabrir(it: Item) {
    const { error } = await sb().from('hojas').update({ finalizado: false })
      .match({ formato: it.formato, hoja: it.hoja, sede: it.sede, alcance: it.alcance, anio: ANIO })
    if (error) setErr(error.message); else void cargar()
  }

  if (!hojas) return <p className="muted">Cargando el avance…</p>
  const estado = (it: Item) => it.fila?.finalizado ? 'fin' : it.fila ? 'edit' : 'sin'
  const vis = items.filter((it) => (!fFmt || it.formato === fFmt) && (!fEst || estado(it) === fEst)
    && (!busca || (donde(it) + ' ' + it.resp.join(' ')).toLowerCase().includes(busca.toLowerCase())))
  const resumen = FORMATOS.map((f) => {
    const xs = items.filter((it) => it.formato === f.id)
    return { id: f.id, nombre: f.nombre, total: xs.length, edit: xs.filter((x) => x.fila).length, fin: xs.filter((x) => x.fila?.finalizado).length }
  }).filter((r) => r.total)
  const tot = { total: items.length, edit: items.filter((x) => x.fila).length, fin: items.filter((x) => x.fila?.finalizado).length }

  return (
    <div className="stack av">
      {err && <p className="aviso err">{err}</p>}
      <div className="av-res">
        <button type="button" className={'av-kpi' + (!fFmt ? ' on' : '')} onClick={() => setFFmt('')}>
          <span>Todas las hojas</span><b>{tot.fin}<small> / {tot.total} finalizadas</small></b>
          <i style={{ ['--p' as string]: `${tot.total ? tot.fin / tot.total * 100 : 0}%`, ['--q' as string]: `${tot.total ? tot.edit / tot.total * 100 : 0}%` }} /><em>{tot.edit} editadas · {tot.total - tot.edit} sin tocar</em></button>
        {resumen.map((r) => (
          <button type="button" key={r.id} className={'av-kpi' + (fFmt === r.id ? ' on' : '')} onClick={() => setFFmt(fFmt === r.id ? '' : r.id)}>
            <span>{r.id} · {r.nombre}</span><b>{r.fin}<small> / {r.total} finalizadas</small></b>
            <i style={{ ['--p' as string]: `${r.fin / r.total * 100}%`, ['--q' as string]: `${r.edit / r.total * 100}%` }} /><em>{r.edit} editadas · {r.total - r.edit} sin tocar</em></button>
        ))}
      </div>

      <div className="card stack">
        <div className="ptool">
          <label className="ctx">Estado
            <select className="cin borde" value={fEst} onChange={(e) => setFEst(e.target.value as typeof fEst)}>
              <option value="">Todas</option><option value="sin">Sin editar</option><option value="edit">Editadas, sin versión final</option><option value="fin">En versión final</option>
            </select></label>
          <label className="ctx">Buscar
            <input className="cin borde" value={busca} placeholder="Sede, marca, área o persona" onChange={(e) => setBusca(e.target.value)} /></label>
          <button type="button" className="btn sm" onClick={() => void cargar()}>Actualizar</button>
          <span className="muted small">{vis.length} hoja{vis.length === 1 ? '' : 's'}</span>
        </div>
        <div className="scroll">
          <table className="ctab av-t">
            <thead><tr><th>Formato</th><th>Hoja</th><th>Responsable</th><th>Editada</th><th>Versión final</th><th /></tr></thead>
            <tbody>
              {vis.map((it) => (
                <tr key={it.k} className={'av-' + estado(it)}>
                  <td className="nowrap"><b>{it.formato}</b></td>
                  <td>{donde(it)}</td>
                  <td className="small">{it.resp.length ? it.resp.join(', ') : <span className="muted">Sin responsable</span>}</td>
                  <td>{it.fila ? <span className="av-chk ok">✓ <small>{fecha(it.fila.actualizado_en)}{it.fila.actualizado_por ? ' · ' + nombre(it.fila.actualizado_por) : ''}</small></span> : <span className="av-chk no">—</span>}</td>
                  <td>{it.fila?.finalizado ? <span className="av-chk fin">✓ <small>{fecha(it.fila.finalizado_en)}{it.fila.finalizado_por ? ' · ' + nombre(it.fila.finalizado_por) : ''}</small></span> : <span className="av-chk no">—</span>}</td>
                  <td>{it.fila?.finalizado && <button type="button" className="btn sm" onClick={() => void reabrir(it)}>Reabrir</button>}</td>
                </tr>
              ))}
              {!vis.length && <tr><td colSpan={6} className="empty">No hay hojas con estos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="muted small">«Editada» = la hoja ya se guardó al menos una vez (fecha y persona del último cambio). «Versión final» = el responsable la cerró: queda bloqueada hasta que administración la reabra. La lista sale de los permisos «Edita» de cada usuario activo, más las hojas que ya existen.</p>
      </div>

      <div className="card stack">
        <h3>Log de versión final</h3>
        <div className="scroll">
          <table className="ctab">
            <thead><tr><th>Fecha</th><th>Acción</th><th>Hoja</th><th>Persona</th></tr></thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.id}><td className="nowrap">{fecha(l.en)}</td>
                  <td>{l.accion === 'finalizar' ? <span className="av-chk fin">Versión final</span> : <span className="av-chk re">Reabierta</span>}</td>
                  <td>{l.formato} · {donde(l)}</td><td>{nombre(l.perfil_id)}</td></tr>
              ))}
              {!log.length && <tr><td colSpan={4} className="empty">Todavía nadie marcó una versión final.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
