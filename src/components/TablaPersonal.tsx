import type { KeyboardEvent } from 'react'
import type { Puesto } from '../formatos/registro'
import { money, pct } from './Hoja'
import { FACTORES, NIVELES, nivelV2 } from '../formatos/factores'

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const TIPOS: [Puesto['tipo'], string][] = [['ninguno', 'Sin variable'], ['pctMB', '% del MB IF&E'], ['pctPrima', '% de primas netas'], ['pctFijo', '% del fijo (bono)'], ['monto', 'Monto fijo S/ al mes']]
const TEXTO = {
  linea: ['Personal de línea (nacional)', 'Puestos que se cargan a toda la línea. El % del MB usa el MB IF&E nacional (sedes y Canal Corporativo); el % de primas usa las primas netas de seguros de las sedes, desde el mes en que se activa cada una.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). En el Total línea IF&E estos gastos se restan aparte y se prorratean a cada sede y al Corporativo según su participación en la facturación de vehículos (unidades × ticket sin IGV), mes a mes: criterio provisional hasta que Contabilidad defina uno. Solo la ven el gerente de línea y administración.'],
  sede: ['Personal compartido de la sede', 'Puestos que atienden a varias marcas y no se pueden asignar a una: caja, asistentes, movilizadores, calidad, supervisores. Los asesores F&I siguen arriba como headcount × sueldo. El % del MB usa el MB IF&E de la sede.',
    'Montos en soles, con el costo laboral y los equipos por persona (factores de empresa). Automático: cada puesto se reparte entre las marcas de la sede según su facturación de vehículos del mes; a mano, los porcentajes deben sumar 100 %. Seguridad y limpieza de terceros siguen como montos mensuales. La tabla la ve quien ve la hoja de la sede.'],
  usede: ['Personal de sede', 'Jefe de sede, administración, caja, PDI, asistentes, movilizadores, calidad: los puestos que no son vendedores de una marca. El bono puede ser un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Automático: cada puesto se reparte entre las marcas de la sede según su facturación de vehículos del mes; a mano, los porcentajes deben sumar 100 %. La tabla la ve quien ve el consolidado de la sede: el jefe de sede y administración.'],
  posv: ['Personal de Posventa de la sede', 'Jefe de Posventa de la sede y los puestos que atienden a varias marcas (recepción, almacén, asesores compartidos). Los puestos de una sola marca van en su hoja de Repuestos, Taller o PyP. El bono puede ser un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Automático: cada puesto se reparte entre las marcas de la sede según su facturación de Posventa del mes; a mano, los porcentajes deben sumar 100 %. Dentro de la marca, va a Repuestos, Taller y PyP por facturación.'],
  sedeint: ['Personal compartido de la sede', 'Jefe de sede, administración, caja y los puestos que atienden a todas las líneas del local. Los puestos de una sola línea van en su consolidado (Unidades, IF&E o Posventa). El bono puede ser un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Suma a los gastos de la sede integral.'],
  negocio: ['Personal del negocio (nacional)', 'Gerente del negocio, jefes multisede, analistas y demás puestos que atienden a todo el negocio y no a una sede. El bono puede ser un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa); en la hoja salen en las filas «Carga laboral» y «Equipos por trabajador».'],
  corp: ['Personal del Canal Corporativo', 'Ejecutivos, asistente, jefe y gerente del canal. Las comisiones van en la hoja, en la fila «Comisiones», con su costo laboral. Si un sueldo cambia en el año, pon una fila hasta el mes anterior y otra desde el mes del cambio.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Suma a los gastos directos fijos del canal.'],
  semi: ['Personal de Seminuevos', 'Coordinador, gerente comercial y demás puestos de Seminuevos que no son vendedores ni tasadores. El variable puede ser un % del MB 3 de Seminuevos, un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Suma a los gastos de la sede de Seminuevos.'],
  area: ['Personal del área', 'Todos los puestos del área de backoffice: jefe, analistas, asistentes, practicantes. El headcount de cada mes sale de esta tabla (puestos activos entre «Desde» y «Hasta»). El bono puede ser un % del fijo o un monto fijo mensual.',
    'Montos en soles: se pasan a dólares con el TC y se les suma la carga laboral y los equipos por persona (factores de empresa); en la hoja salen en las filas «Carga laboral» y «Equipos por trabajador». La tabla la ve quien ve la hoja del área.'],
  marketing: ['Personal del área de marketing', 'Jefe, analistas, diseño, community y demás puestos del área. El bono puede ser un % del fijo o un monto fijo mensual. Quien esté en la tabla no se cuenta en el headcount de arriba: si cargas a todo el equipo aquí, deja el headcount en 0 (los equipos de quienes están en la tabla ya van en la tabla).',
    'Montos en soles: se pasan a dólares con el TC y se les suma el costo laboral y los equipos por persona (factores de empresa). Suma a los gastos del área, que van a FU-003. La tabla la ve quien ve la hoja Marketing total.'],
} as const
const TIPOS_DE = { area: ['ninguno', 'pctFijo', 'monto'], linea: ['ninguno', 'pctMB', 'pctPrima', 'pctFijo', 'monto'], sede: ['ninguno', 'pctMB', 'pctFijo', 'monto'], marketing: ['ninguno', 'pctFijo', 'monto'], usede: ['ninguno', 'pctFijo', 'monto'], posv: ['ninguno', 'pctFijo', 'monto'], sedeint: ['ninguno', 'pctFijo', 'monto'], negocio: ['ninguno', 'pctFijo', 'monto'], corp: ['ninguno', 'pctFijo', 'monto'], semi: ['ninguno', 'pctMB', 'pctFijo', 'monto'] } as const
/** A dónde va el costo del puesto si no se elige otro: MC del negocio, o gasto general en las áreas de FU-003. */
export const NIVEL_DEFECTO = { linea: 'mc', sede: 'mc', usede: 'mc', posv: 'mc', sedeint: 'mc', negocio: 'mc', corp: 'mc', semi: 'mc', marketing: 'mc', area: 'gg' } as const
const leer = (s: string) => { const v = parseFloat(String(s).replace(/,/g, '').replace('%', '')); return isFinite(v) ? v : 0 }
const suma = (a: number[]) => a.reduce((x, y) => x + y, 0)
const titulo = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

export type CostoPlan = { tot: number[]; filas: { tot: number[] }[]; marcas: Record<string, number> }

interface Props {
  tipo: 'linea' | 'sede' | 'marketing' | 'usede' | 'posv' | 'sedeint' | 'negocio' | 'corp' | 'semi' | 'area'
  filas: Puesto[]
  /** marcas de la sede (para el reparto a mano) */
  marcas: string[]
  tc: number
  costo: CostoPlan | null
  editable: boolean
  onCambio: (filas: Puesto[]) => void
  onTc: (tc: number) => void
  /** FU-003: sedes para asignar cada puesto (vacío = General) */
  sedes?: string[]
}

/** Tabla de personal: puestos que se cargan a la sede o a toda la línea, con su fijo, variable y meses activos. */
export default function TablaPersonal({ tipo, filas, marcas, tc, costo, editable, onCambio, onTc, sedes }: Props) {
  const S = !!sedes && tipo === 'area'
  const L = tipo === 'linea' || tipo === 'marketing' || tipo === 'semi' || tipo === 'sedeint' || tipo === 'negocio' || tipo === 'corp' || tipo === 'area' // sin reparto por marca
  const [tit, desc, nota] = TEXTO[tipo]
  const set = (i: number, cambio: Partial<Puesto>) => onCambio(filas.map((f, j) => (j === i ? { ...f, ...cambio } : f)))
  const enter = (e: KeyboardEvent) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()
  const selMes = (v: number, on: (n: number) => void, lab: string) => (
    <select className="cin borde mes" value={v} disabled={!editable} aria-label={lab} onChange={(e) => on(+e.target.value)}>
      {MESES.map((m, j) => <option key={m} value={j + 1}>{m}</option>)}
    </select>
  )
  const nuevo: Puesto = { cargo: 'Nuevo puesto', nombre: '', fijo: 0, tipo: 'ninguno', val: 0, desde: 1, hasta: 12, nivel: NIVEL_DEFECTO[tipo], ...(L ? {} : { rep: 'auto' as const }) }

  return (
    <div className="card stack tpers">
      <div className="tpers-head">
        <div>
          <h3>{tit}</h3>
          <p className="muted small">{desc}</p>
        </div>
        <label className="ctx">TC S/ por US$
          <input className="inp" key={'tc' + tc} defaultValue={tc} inputMode="decimal" disabled={!editable} aria-label="Tipo de cambio"
            onBlur={(e) => onTc(leer(e.target.value) || 3.4)} onKeyDown={enter} />
        </label>
        {editable && <button className="btn-agregar" type="button" onClick={() => onCambio([...filas, nuevo])}>+ Agregar puesto</button>}
      </div>
      <div className="sheet-wrap">
        <table className="sheet tpers-t">
          <thead><tr><th>Cargo</th><th>Nombre (opcional)</th><th>Fijo mensual S/</th><th>Variable</th><th>Desde</th><th>Hasta</th><th title="A dónde va el costo del puesto: al margen de contribución del negocio o a los gastos generales">Va a</th>{S && <th>Sede</th>}
            {!L && <th>Reparto por marca</th>}<th className="n">Costo 2027 US$</th>{editable && <th />}</tr></thead>
          <tbody>
            {filas.length === 0 && <tr><td colSpan={(L ? 9 : 10) + (S ? 1 : 0)} className="muted">Sin puestos todavía{editable ? ': usa «Agregar puesto».' : '.'}</td></tr>}
            {filas.map((f, i) => {
              const esPct = f.tipo === 'pctMB' || f.tipo === 'pctPrima' || f.tipo === 'pctFijo'
              const man = !!f.rep && typeof f.rep === 'object'
              const rep = man ? f.rep as Record<string, number> : {}
              const sm = marcas.reduce((a, m) => a + (Number(rep[m]) || 0), 0)
              return (
                <tr key={i}>
                  <td><input className="inp txt" key={'c' + i + f.cargo} defaultValue={f.cargo} disabled={!editable} aria-label="Cargo"
                    onBlur={(e) => e.target.value !== f.cargo && set(i, { cargo: e.target.value })} onKeyDown={enter} /></td>
                  <td><input className="inp txt" key={'n' + i + (f.nombre ?? '')} defaultValue={f.nombre ?? ''} placeholder="Vacante o nombre" disabled={!editable} aria-label="Nombre"
                    onBlur={(e) => e.target.value !== (f.nombre ?? '') && set(i, { nombre: e.target.value })} onKeyDown={enter} /></td>
                  <td><input className="inp" key={'f' + i + f.fijo} defaultValue={f.fijo} inputMode="decimal" disabled={!editable} aria-label="Fijo mensual en soles"
                    onBlur={(e) => leer(e.target.value) !== f.fijo && set(i, { fijo: leer(e.target.value) })} onKeyDown={enter} /></td>
                  <td>
                    <select className="cin borde" value={f.tipo} disabled={!editable} aria-label="Tipo de variable"
                      onChange={(e) => { const t = e.target.value as Puesto['tipo']; set(i, t === 'pctPrima' ? { tipo: t, pSede: f.pSede || 'AREQUIPA', pDesde: f.pDesde || 1, pResto: f.pResto || 1 } : { tipo: t }) }}>
                      {TIPOS.filter(([v]) => (TIPOS_DE[tipo] as readonly string[]).includes(v) || v === f.tipo).map(([v, n]) => <option key={v} value={v}>{tipo === 'semi' && v === 'pctMB' ? '% del MB 3' : n}</option>)}
                    </select>
                    {f.tipo !== 'ninguno' && <> <input className="inp sm" key={'v' + i + f.val + f.tipo} defaultValue={esPct ? Math.round(f.val * 1e6) / 1e4 : f.val} inputMode="decimal" disabled={!editable} aria-label="Valor del variable"
                      onBlur={(e) => { const v = esPct ? leer(e.target.value) / 100 : leer(e.target.value); if (v !== f.val) set(i, { val: v }) }} onKeyDown={enter} /> {esPct ? '%' : 'S/'}</>}
                    {f.tipo === 'pctPrima' && <div className="sub2">
                      <span>{titulo(f.pSede || 'AREQUIPA')} desde</span>{selMes(f.pDesde || 1, (n) => set(i, { pDesde: n }), 'Mes de inicio en la sede piloto')}
                      <span>resto de sedes desde</span>{selMes(f.pResto || 1, (n) => set(i, { pResto: n }), 'Mes de inicio en el resto de sedes')}
                    </div>}
                  </td>
                  <td>{selMes(f.desde || 1, (n) => set(i, { desde: n }), 'Desde')}</td>
                  <td>{selMes(f.hasta || 12, (n) => set(i, { hasta: n }), 'Hasta')}</td>
                  <td><select className="cin borde" value={nivelV2(f.nivel, NIVEL_DEFECTO[tipo])} disabled={!editable} aria-label={`A dónde va el costo de ${f.cargo}`} onChange={(e) => set(i, { nivel: e.target.value })}>
                    {NIVELES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></td>
                  {S && <td><select className="cin borde" value={f.sedeA ?? ''} disabled={!editable} aria-label={`Sede de ${f.cargo}`} onChange={(e) => set(i, { sedeA: e.target.value })}>
                    <option value="">General</option>{sedes!.map((sd) => <option key={sd} value={sd}>{sd.charAt(0) + sd.slice(1).toLowerCase()}</option>)}</select></td>}
                  {!L && <td>
                    <select className="cin borde" value={man ? 'man' : 'auto'} disabled={!editable} aria-label="Tipo de reparto"
                      onChange={(e) => set(i, { rep: e.target.value === 'man' ? Object.fromEntries(marcas.map((m, j) => [m, j ? 0 : 100])) : 'auto' })}>
                      <option value="auto">Automático por facturación</option><option value="man">Porcentajes a mano</option>
                    </select>
                    {man && <div className="sub2">
                      {marcas.map((m) => <span key={m}>{m} <input className="inp sm" key={'r' + i + m + (rep[m] ?? 0)} defaultValue={Number(rep[m]) || 0} inputMode="decimal" disabled={!editable} aria-label={`% ${m}`}
                        onBlur={(e) => set(i, { rep: { ...rep, [m]: leer(e.target.value) } })} onKeyDown={enter} /> %</span>)}
                      <b className={Math.abs(sm - 100) < 0.01 ? 'muted' : 'malo'}>Σ {sm} %</b>
                    </div>}
                  </td>}
                  <td className="n">{costo ? money(suma(costo.filas[i]?.tot ?? [])) : ''}</td>
                  {editable && <td><button className="del" type="button" aria-label={`Quitar ${f.cargo}`} onClick={() => onCambio(filas.filter((_, j) => j !== i))}>×</button></td>}
                </tr>
              )
            })}
          </tbody>
          <tfoot><tr><td colSpan={(L ? 7 : 8) + (S ? 1 : 0)}>Total de la tabla (fijo + variable + costo laboral {pct(FACTORES.lab)} + equipos US$ {FACTORES.eq} por persona al mes)</td><td className="n">{costo ? money(suma(costo.tot)) : ''}</td>{editable && <td />}</tr></tfoot>
        </table>
      </div>
      {!L && costo && Object.keys(costo.marcas).length > 0 && (
        <div className="prep">
          <div><small>Reparto 2027 por marca</small><b>{Object.keys(costo.marcas).length} marcas</b></div>
          {Object.entries(costo.marcas).map(([m, v]) => <div key={m}><small>{m}</small><b>{money(v)}</b><small>{pct(v / (suma(costo.tot) || 1))}</small></div>)}
        </div>
      )}
      <p className="muted small">{nota}</p>
    </div>
  )
}
