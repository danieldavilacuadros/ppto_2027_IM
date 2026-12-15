// Avisos de cambios para los usuarios de una línea: se muestran en Inicio y en la carga de su formato hasta que la
// persona pulse «Entendido» (queda guardado en su navegador). Se dirigen por línea, nunca por nombre.
import { useState } from 'react'

interface Aviso { id: string; fecha: string; lineas: string[]; texto: string }
export const AVISOS: Aviso[] = [
  { id: '2026-12-15-mkt-semi', fecha: '15/12/2026', lineas: ['marketing'],
    texto: 'Se deshabilitó el marketing de Seminuevos. Por decisión de la gerencia, el marketing de Marketing no participa en Seminuevos: la hoja «Seminuevos» ya no está en tu formato (FU-001-B) y ese gasto ya no se descuenta en el presupuesto de Seminuevos. Lo que habías cargado ahí queda guardado, pero no se usa. Seminuevos mantiene su propio marketing (un % de su MB 1).' },
]
const clave = (id: string) => 'ppto-aviso-' + id
const visto = (id: string) => { try { return localStorage.getItem(clave(id)) === '1' } catch { return false } }

/** Avisos vigentes para alguna de las líneas dadas. */
export function Avisos({ lineas }: { lineas: string[] }) {
  const [, refrescar] = useState(0)
  const xs = AVISOS.filter((a) => a.lineas.some((l) => lineas.includes(l)) && !visto(a.id))
  if (!xs.length) return null
  return <>{xs.map((a) => (
    <p key={a.id} className="ay-nota ojo">
      <b>Aviso · {a.fecha}</b>
      <span>{a.texto} <button type="button" className="btn sm" style={{ marginLeft: 8 }}
        onClick={() => { try { localStorage.setItem(clave(a.id), '1') } catch { /* sin almacenamiento */ } refrescar((n) => n + 1) }}>Entendido</button></span>
    </p>))}</>
}
