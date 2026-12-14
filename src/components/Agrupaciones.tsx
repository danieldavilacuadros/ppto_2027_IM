import { useState, type KeyboardEvent } from 'react'

export interface Grupo { id: string; n: string; c: { id: string; n: string; s?: string }[] }

interface Props {
  grupos: Grupo[]
  editable: boolean
  /** hoja de conceptos de empresa: los conceptos de «Inversiones» son proyectos */
  proyectos?: boolean
  /** hoja de gastos del negocio (FU-008-N) */
  negocio?: boolean
  /** sedes para asignar cada concepto (vacío = General) */
  sedes?: string[]
  /** nuevas agrupaciones y las claves de conceptos borrados (para quitar sus montos) */
  onCambio: (grupos: Grupo[], quitar: string[]) => void
}

const nuevoId = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const enter = (e: KeyboardEvent) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()

/** FU-003: agrupaciones y conceptos que arma cada área. Los montos se llenan en la hoja, en las filas amarillas. */
export default function Agrupaciones({ grupos, editable, proyectos, negocio, sedes, onCambio }: Props) {
  const [borrar, setBorrar] = useState('')
  const set = (gs: Grupo[], quitar: string[] = []) => { setBorrar(''); onCambio(gs, quitar) }
  const renG = (gi: number, n: string) => set(grupos.map((g, i) => (i === gi ? { ...g, n } : g)))
  const renC = (gi: number, ci: number, n: string) => set(grupos.map((g, i) => (i === gi ? { ...g, c: g.c.map((c, j) => (j === ci ? { ...c, n } : c)) } : g)))
  const setS = (gi: number, ci: number, sd: string) => set(grupos.map((g, i) => (i === gi ? { ...g, c: g.c.map((c, j) => (j === ci ? { ...c, s: sd } : c)) } : g)))
  const addC = (gi: number) => set(grupos.map((g, i) => (i === gi ? { ...g, c: [...g.c, { id: nuevoId('c_'), n: proyectos && g.id === 'inv' ? 'Nuevo proyecto' : 'Nuevo concepto' }] } : g)))
  const delC = (gi: number, ci: number) => set(grupos.map((g, i) => (i === gi ? { ...g, c: g.c.filter((_, j) => j !== ci) } : g)), [grupos[gi].c[ci].id])
  const delG = (gi: number) => set(grupos.filter((_, i) => i !== gi), grupos[gi].c.map((c) => c.id))
  const addG = () => set([...grupos, { id: nuevoId('g_'), n: 'Nueva agrupación', c: [] }])
  // borrar pide un segundo clic
  const boton = (clave: string, txt: string, accion: () => void, lab: string) => (
    <button type="button" className={'agr-del' + (borrar === clave ? ' armado' : '')} aria-label={lab}
      onClick={() => (borrar === clave ? accion() : setBorrar(clave))}>{borrar === clave ? '¿Seguro? ' + txt : txt}</button>
  )

  return (
    <div className="card stack agr">
      <div>
        <h3>{proyectos ? 'Inversiones y otros conceptos' : negocio ? 'Agrupaciones y conceptos del negocio' : 'Agrupaciones y conceptos del área'}</h3>
        <p className="muted small">{negocio
          ? 'Personal sale siempre (de la tabla de personal). Vienen creadas Financieros, Provisiones, Inversiones del negocio y Otros: cámbiales el nombre, agrega o quita conceptos según el negocio. La sede de cada concepto es opcional («General» = todo el negocio). Los montos de cada mes se llenan en la hoja de abajo, en las filas amarillas.'
          : proyectos
          ? 'Cada proyecto de inversión es un concepto de «Inversiones de empresa»: ponle el nombre del proyecto y llena su monto de cada mes en la hoja de abajo. Puedes crear otras agrupaciones si hace falta.'
          : 'Personal sale siempre (de la tabla de personal). Aquí creas las demás agrupaciones del área (por ejemplo, «Mantenimiento de sistemas») y sus conceptos (DMS, SAP…). Los montos de cada mes se llenan en la hoja de abajo, en las filas amarillas.'}</p>
      </div>
      {!grupos.length && <p className="muted small">Todavía no hay agrupaciones{editable ? ': usa «Agregar agrupación».' : '.'}</p>}
      {grupos.map((g, gi) => (
        <div key={g.id} className="agr-g">
          <div className="agr-gh">
            <input className="inp txt" key={'g' + g.id + g.n} defaultValue={g.n} disabled={!editable} aria-label="Nombre de la agrupación"
              onBlur={(e) => e.target.value.trim() && e.target.value !== g.n && renG(gi, e.target.value.trim())} onKeyDown={enter} />
            {editable && boton('g' + g.id, 'Eliminar agrupación', () => delG(gi), `Eliminar la agrupación ${g.n} con sus conceptos`)}
          </div>
          <ul className="agr-c">
            {g.c.map((c, ci) => (
              <li key={c.id}>
                <input className="inp txt" key={'c' + c.id + c.n} defaultValue={c.n} disabled={!editable} aria-label={`Nombre del concepto en ${g.n}`}
                  onBlur={(e) => e.target.value.trim() && e.target.value !== c.n && renC(gi, ci, e.target.value.trim())} onKeyDown={enter} />
                {sedes && <select className="cin borde agr-sede" value={c.s ?? ''} disabled={!editable} aria-label={`Sede de ${c.n}`} onChange={(e) => setS(gi, ci, e.target.value)}>
                  <option value="">General</option>{sedes.map((sd) => <option key={sd} value={sd}>{sd.charAt(0) + sd.slice(1).toLowerCase()}</option>)}</select>}
                {editable && boton('c' + c.id, '×', () => delC(gi, ci), `Eliminar el concepto ${c.n}`)}
              </li>
            ))}
            {editable && <li><button type="button" className="btn-agregar sec" onClick={() => addC(gi)}>+ Agregar {proyectos && g.id === 'inv' ? 'proyecto' : 'concepto'}</button></li>}
          </ul>
        </div>
      ))}
      {editable && <div><button type="button" className="btn-agregar" onClick={addG}>+ Agregar agrupación</button></div>}
    </div>
  )
}
