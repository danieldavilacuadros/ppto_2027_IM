import { useState } from 'react'
import { sb } from '../../lib/supabase'
import type { Catalogo } from '../../lib/catalogo'
import type { Acceso, Nivel } from '../../lib/tipos'
import { guardarNiveles, type useConfig } from './datos'

type Cfg = ReturnType<typeof useConfig>
const slug = (s: string) => 'a-' + s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)

/** Mantenimiento de FU-003: áreas de backoffice (hojas de la línea «empresa») y su responsable. */
export default function Areas({ cfg, cat }: { cfg: Cfg; cat: Catalogo }) {
  const linea = cat.lineas.find((l) => l.id === 'empresa')
  const [areas, setAreas] = useState<[string, string][]>(() => linea?.extras ?? [])
  const [nueva, setNueva] = useState('')
  const [msg, setMsg] = useState('')
  const [quien, setQuien] = useState<Record<string, string>>({})
  const [nivel, setNivel] = useState<Record<string, Nivel>>({})
  const [borrar, setBorrar] = useState('')
  const usuarios = cfg.perfiles.filter((p) => p.rol === 'usuario' && p.activo)

  if (!linea) return <div className="card"><p className="aviso err">No existe la línea «Empresa» (FU-003) en el catálogo.</p></div>

  async function guardar(lista: [string, string][], txt: string) {
    setAreas(lista)
    const { error } = await sb().from('lineas').update({ extras: lista }).eq('id', 'empresa')
    setMsg(error ? 'No se pudo guardar: ' + error.message : txt)
  }
  const agregar = () => {
    const n = nueva.trim(); if (!n) return
    let id = slug(n); let k = 2
    while (areas.some(([x]) => x === id)) id = slug(n) + '-' + k++
    setNueva('')
    void guardar([...areas, [id, n]], `Área «${n}» creada. Asígnale su responsable.`)
  }
  const resp = (id: string) => cfg.accesos.filter((a) => a.linea === 'empresa' && a.sede === '*' && a.alcance === id)
  async function asignar(id: string, perfil: string, nv: Nivel) {
    if (!perfil) return
    cfg.setAccesos((as) => {
      const resto = as.filter((a) => !(a.perfil_id === perfil && a.linea === 'empresa' && a.sede === '*' && a.alcance === id))
      return nv ? [...resto, { perfil_id: perfil, linea: 'empresa', sede: '*', alcance: id, puede_editar: nv === 'e' } as Acceso] : resto
    })
    try { await guardarNiveles(perfil, [{ linea: 'empresa', sede: '*', alcance: id, nivel: nv }]); setMsg('Responsable guardado.') }
    catch (e) { setMsg('No se pudo guardar el responsable: ' + (e as Error).message); void cfg.recargar() }
  }
  const nombre = (pid: string) => { const p = cfg.perfiles.find((x) => x.id === pid); return p ? (p.nombre || p.email) : pid }

  return (
    <div className="stack">
      <div className="card stack">
        <div>
          <h3>Áreas de backoffice · FU-003 Estructura</h3>
          <p className="muted small">Cada área tiene su hoja en Formatos › FU-003 · Estructura: Personal (tabla de personal) siempre, y las agrupaciones y conceptos que el área necesite. Asigna a cada área su responsable: «Edita» la llena, «Ve» solo la consulta. Gerencia general y administración ven todas. Si quitas un área, su hoja guardada no se borra: solo deja de aparecer y de sumar.</p>
        </div>
        <div className="ptool">
          <label className="ctx">Nueva área
            <input className="cin borde" value={nueva} placeholder="Ej.: Sistemas" maxLength={60} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()} />
          </label>
          <button type="button" className="btn" onClick={agregar} disabled={!nueva.trim()}>+ Agregar área</button>
          {msg && <span className="muted small" role="status">{msg}</span>}
        </div>
      </div>
      <div className="card flush">
        <table className="areas-t" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th>Área</th><th>Responsables</th><th>Asignar responsable</th><th /></tr></thead>
          <tbody>
            {!areas.length && <tr><td colSpan={4} className="muted">Todavía no hay áreas: crea la primera arriba.</td></tr>}
            {areas.map(([id, n], i) => (
              <tr key={id}>
                <td><input className="cin borde" key={id + n} defaultValue={n} aria-label="Nombre del área" maxLength={60}
                  onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== n) void guardar(areas.map((a, j) => (j === i ? [id, v] : a)), 'Nombre del área actualizado.') }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /></td>
                <td><div className="resp">
                  {resp(id).length ? resp(id).map((a) => (
                    <span key={a.perfil_id}>{nombre(a.perfil_id)} <em>{a.puede_editar ? 'Edita' : 'Ve'}</em>
                      <button type="button" className="del" aria-label={`Quitar a ${nombre(a.perfil_id)}`} onClick={() => void asignar(id, a.perfil_id, '')}>×</button></span>
                  )) : <small className="muted">Sin responsable</small>}
                </div></td>
                <td><div className="ptool">
                  <select className="cin borde" value={quien[id] ?? ''} onChange={(e) => setQuien({ ...quien, [id]: e.target.value })} aria-label={`Responsable de ${n}`}>
                    <option value="">Elige a la persona…</option>
                    {usuarios.map((p) => <option key={p.id} value={p.id}>{p.nombre || p.email}{p.cargo ? ' · ' + p.cargo : ''}</option>)}
                  </select>
                  <select className="cin borde" value={nivel[id] ?? 'e'} onChange={(e) => setNivel({ ...nivel, [id]: e.target.value as Nivel })} aria-label="Nivel de acceso">
                    <option value="e">Edita</option><option value="v">Ve</option>
                  </select>
                  <button type="button" className="btn sm" disabled={!quien[id]} onClick={() => { void asignar(id, quien[id], nivel[id] ?? 'e'); setQuien({ ...quien, [id]: '' }) }}>Asignar</button>
                </div></td>
                <td><button type="button" className={'agr-del' + (borrar === id ? ' armado' : '')}
                  onClick={() => { if (borrar !== id) { setBorrar(id); return } setBorrar(''); void guardar(areas.filter(([x]) => x !== id), `Área «${n}» quitada (su hoja guardada se conserva).`) }}>
                  {borrar === id ? '¿Seguro? Quitar área' : 'Quitar área'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Los usuarios nuevos se crean en la pestaña Usuarios. También puedes dar acceso a un área desde Permisos › línea Empresa.</p>
    </div>
  )
}
