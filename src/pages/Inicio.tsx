import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sb } from '../lib/supabase'
import { useSesion } from '../lib/sesion'
import { useCatalogo } from '../lib/catalogo'
import type { Acceso, Jefatura } from '../lib/tipos'
import { VerComoSelector } from '../components/VerComo'
import { hojasDeAcceso } from './config/Avance'
import { FORMATOS } from '../formatos/registro'
import { Avisos } from '../components/Avisos'

/** Resumen de lo que ve y edita el usuario conectado; administración puede «ver como» otro usuario. */
export default function Inicio() {
  const { perfil, esAdmin, verComo: elegido, session } = useSesion()
  const claveInicial = !esAdmin && !session?.user.user_metadata?.clave_propia
  const mostrado = esAdmin ? elegido : perfil

  return (
    <section className="stack">
      <div>
        <div className="eyebrow">{perfil?.cargo || 'Usuario'}</div>
        <h1>Hola, {perfil?.nombre || perfil?.email}</h1>
        <p className="muted">{esAdmin
          ? 'Tienes acceso de administración: ves y editas todo. Con «Ver como» revisas lo que verá cada usuario antes de invitarlo.'
          : 'Este es el resumen de lo que puedes ver y editar en el presupuesto 2027.'}</p>
      </div>

      {claveInicial && (
        <p className="ay-nota ojo"><b>Ojo</b><span>Estás usando la contraseña inicial. <Link to="/cuenta">Cámbiala aquí</Link> por una que solo tú conozcas; toma un minuto.</span></p>
      )}

      {esAdmin && (
        <div className="card vercomo">
          <VerComoSelector />
          <p className="muted small">{elegido
            ? `Vista de prueba: así verá su inicio ${elegido.nombre || elegido.email}. También aplica en Formatos.`
            : 'Elige un usuario para ver su inicio y sus hojas tal como las verá él.'}</p>
        </div>
      )}

      {mostrado && <ResumenPermisos perfilId={mostrado.id} />}
    </section>
  )
}

function ResumenPermisos({ perfilId }: { perfilId: string }) {
  const { cat } = useCatalogo()
  const [accesos, setAccesos] = useState<Acceso[] | null>(null)
  const [jefs, setJefs] = useState<Jefatura[]>([])

  useEffect(() => {
    setAccesos(null)
    sb().from('accesos').select('*').eq('perfil_id', perfilId).then(({ data }) => setAccesos((data ?? []) as Acceso[]))
    sb().from('jefaturas').select('*').then(({ data }) => setJefs((data ?? []) as Jefatura[]))
  }, [perfilId])

  const nombreAlcance = (a: Acceso) => {
    if (a.alcance === '*') return a.sede === '*' ? 'Todo el formato' : `Consolidado de ${a.sede}`
    if (a.alcance.startsWith('@')) return `Consolidado de ${jefs.find((j) => j.id === a.alcance.slice(1))?.nombre ?? 'jefatura'}`
    const extra = cat?.lineas.find((x) => x.id === a.linea)?.extras.find(([k]) => k === a.alcance)
    return extra ? extra[1] : a.alcance
  }
  const misJefaturas = jefs.filter((j) => j.jefe === perfilId)

  if (accesos === null) return <p className="muted">Cargando permisos…</p>
  if (!accesos.length) return <div className="card"><p className="muted">Sin permisos asignados todavía.</p></div>

  return (
    <div className="stack">
      {misJefaturas.length > 0 && (
        <p className="muted">Jefe de: {misJefaturas.map((j) => <span key={j.id} className="tg e" style={{ marginRight: 4 }}>{j.nombre} · {j.sede}</span>)}</p>
      )}
      <Avisos lineas={[...new Set(accesos.map((a) => a.linea))]} />
      <MiAvance accesos={accesos} />
      <div className="grid-cards">
        {(cat?.lineas ?? []).filter((l) => accesos.some((a) => a.linea === l.id)).map((l) => {
          const xs = accesos.filter((a) => a.linea === l.id)
          const porSede = new Map<string, Acceso[]>()
          xs.forEach((a) => porSede.set(a.sede, [...(porSede.get(a.sede) ?? []), a]))
          const edita = xs.some((a) => a.puede_editar)
          return (
            <div className="card" key={l.id}>
              <div className="eyebrow">{l.formato}</div>
              <h3>{l.nombre} <span className={'tg ' + (edita ? 'e' : 'v')}>{edita ? 'llena' : 'solo ve'}</span></h3>
              {[...porSede.entries()].map(([sede, as]) => (
                <div key={sede} className="linea-sede">
                  <b>{sede === '*' ? 'Sin sede' : sede}</b>
                  <span className="tagl">{as.map((a) => (
                    <span key={a.alcance} className={'tg ' + (a.puede_editar ? 'e' : 'v')}>{nombreAlcance(a)} · {a.puede_editar ? 'edita' : 've'}</span>
                  ))}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface Fila { formato: string; hoja: string; sede: string; alcance: string; actualizado_en: string; finalizado: boolean; finalizado_en: string | null }
const fecha = (x?: string | null) => x ? new Date(x).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
const tit = (x: string) => x.charAt(0) + x.slice(1).toLowerCase()

/** Las hojas que la persona debe llenar, con su avance: si ya la editó y si ya la cerró como versión final. */
function MiAvance({ accesos }: { accesos: Acceso[] }) {
  const { cat } = useCatalogo()
  const nav = useNavigate()
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const esperadas = accesos.filter((a) => a.puede_editar).flatMap((a) => hojasDeAcceso(a.linea, a.sede, a.alcance).map(([f, h]) => ({ formato: f, hoja: h, sede: a.sede, alcance: a.alcance })))
  const formatos = [...new Set(esperadas.map((e) => e.formato))].join(',')
  useEffect(() => {
    if (!formatos) { setFilas([]); return }
    sb().from('hojas').select('formato, hoja, sede, alcance, actualizado_en, finalizado, finalizado_en').eq('anio', 2027).in('formato', formatos.split(',')).range(0, 4999)
      .then(({ data }) => setFilas((data ?? []) as Fila[]))
  }, [formatos])
  if (!esperadas.length) return null
  if (!filas) return <p className="muted">Cargando tu avance…</p>
  const areas = new Map(cat?.lineas.find((l) => l.id === 'empresa')?.extras ?? [])
  const items = esperadas.map((e) => ({ ...e, fila: filas.find((f) => f.formato === e.formato && f.hoja === e.hoja && f.sede === e.sede && f.alcance === e.alcance) }))
  const fin = items.filter((i) => i.fila?.finalizado).length, edit = items.filter((i) => i.fila).length
  const nomHoja = (f: string, h: string) => FORMATOS.find((x) => x.id === f)?.hojas.find((x) => x.id === h)?.nombre ?? h
  const abrir = (i: typeof items[number]) => {
    try {
      localStorage.setItem('ppto-fmt', i.formato); localStorage.setItem('ppto-hoja', i.hoja)
      if (i.sede !== '*') localStorage.setItem('ppto-sede', i.sede)
      if (i.formato === 'FU-003' && i.hoja === 'area') localStorage.setItem('ppto-area', i.alcance)
      else if (i.alcance !== '*' && i.sede !== '*') localStorage.setItem('ppto-marca', i.alcance)
    } catch { /* sin almacenamiento */ }
    nav('/formatos')
  }
  return (
    <div className="card stack mi-av">
      <div className="mi-av-cab">
        <div><h3>Tu avance</h3><p className="muted small">Cada hoja que te toca llenar. Cuando la termines, entra y pulsa «✓ Versión final»: queda cerrada hasta que administración la reabra.</p></div>
        <div className="mi-av-num"><b>{fin}<small> / {items.length}</small></b><span>en versión final</span></div>
      </div>
      <i className="mi-av-barra" style={{ ['--p' as string]: `${fin / items.length * 100}%`, ['--q' as string]: `${edit / items.length * 100}%` }} />
      <div className="scroll"><table className="ctab">
        <thead><tr><th>Formato</th><th>Hoja</th><th>Editada</th><th>Versión final</th><th /></tr></thead>
        <tbody>{items.map((i) => (
          <tr key={`${i.formato}|${i.hoja}|${i.sede}|${i.alcance}`} className={i.fila?.finalizado ? 'av-fin' : ''}>
            <td className="nowrap"><b>{i.formato}</b></td>
            <td>{[nomHoja(i.formato, i.hoja), i.sede !== '*' ? tit(i.sede) : '', i.alcance !== '*' && i.alcance !== i.hoja ? (areas.get(i.alcance) ?? i.alcance) : ''].filter(Boolean).join(' · ')}</td>
            <td>{i.fila ? <span className="av-chk ok">✓ <small>{fecha(i.fila.actualizado_en)}</small></span> : <span className="av-chk no">Pendiente</span>}</td>
            <td>{i.fila?.finalizado ? <span className="av-chk fin">✓ <small>{fecha(i.fila.finalizado_en)}</small></span> : <span className="av-chk no">—</span>}</td>
            <td><button type="button" className="btn sm" onClick={() => abrir(i)}>Abrir</button></td>
          </tr>))}</tbody>
      </table></div>
    </div>
  )
}
