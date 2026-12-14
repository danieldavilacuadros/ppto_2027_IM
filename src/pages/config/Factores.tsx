import { useEffect, useState } from 'react'
import { cargarFactores, guardarFactores, FACTORES_DEFECTO } from '../../formatos/factores'

const leer = (s: string) => { const v = parseFloat(String(s).replace(/,/g, '').replace('%', '')); return isFinite(v) ? v : NaN }

/** Factores de empresa: costo laboral y equipos por persona, un solo valor para todas las tablas de personal y hojas. */
export default function Factores() {
  const [lab, setLab] = useState('')
  const [eq, setEq] = useState('')
  const [msg, setMsg] = useState('')
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    void cargarFactores(true).then((f) => { setLab(String(Math.round(f.lab * 10000) / 100)); setEq(String(f.eq)) })
  }, [])
  const l = leer(lab), e = leer(eq)
  const ok = isFinite(l) && l >= 0 && l <= 200 && isFinite(e) && e >= 0 && e <= 10000

  async function guardar() {
    if (!ok) return
    setGuardando(true); setMsg('')
    const err = await guardarFactores({ lab: l / 100, eq: e })
    setGuardando(false)
    setMsg(err ? 'No se pudo guardar: ' + err : 'Guardado. Todas las hojas y el Resumen usan estos factores desde ahora.')
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div>
          <h3>Factores de empresa</h3>
          <p className="muted small">Un solo valor para toda la empresa. Se aplican en todas las tablas de personal (Unidades, IF&amp;E, Marketing, Seminuevos y las áreas de FU-003) y en los supuestos de costo laboral y equipos de cada hoja, que ya no se cambian hoja por hoja.</p>
        </div>
        <div className="ptool">
          <label className="ctx">Costo laboral (% sobre fijo + variable)
            <input className="cin borde" value={lab} inputMode="decimal" onChange={(ev) => setLab(ev.target.value)} aria-label="Costo laboral en porcentaje" /> %
          </label>
          <label className="ctx">Equipos por persona (US$ al mes: celular, equipos, licencias)
            <input className="cin borde" value={eq} inputMode="decimal" onChange={(ev) => setEq(ev.target.value)} aria-label="Equipos por persona en dólares al mes" />
          </label>
          <button type="button" className="btn" onClick={() => void guardar()} disabled={!ok || guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          {msg && <span className="muted small" role="status">{msg}</span>}
        </div>
        <p className="muted small">Por defecto: costo laboral {FACTORES_DEFECTO.lab * 100} % y equipos US$ {FACTORES_DEFECTO.eq} por persona al mes. Los equipos se cuentan por cada puesto activo de las tablas de personal y por cada vendedor o tasador que la hoja calcula con su headcount.</p>
      </div>
    </div>
  )
}
