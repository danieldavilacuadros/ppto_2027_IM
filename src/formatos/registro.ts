// Registro de formatos: qué hojas tiene cada uno, sus valores de ejemplo, filas y cómo se calcula.
import { XL, computeCol, FILAS as FILAS001 } from './fu001.js'
import { XA, LEAF, columnsA, rowsA, rowsTotalA, totalA, acumularA, conPlanSede, baseLineaA, lineaA, aplicarLineaA, rowsLinea } from './fu001a.js'
import { XB, columnsB, rowsB, conPlanB } from './fu001b.js'
import { XU, computeSede, rowsSede } from './fu001sede.js'
import { XS, computeS, rowsS } from './fu004s.js'
import { XLUB, computeL, rowsL } from './fu006l.js'
import { X002, compute002, rows002, X002S, computeSede002, rowsSede002 } from './fu002.js'
import { ejemplo003, filas003, calcular003 } from './fu003'
import { XSI, computeSI, rowsSI } from './fu007s.js'
import { XC, computeC, rowsC } from './fu005c.js'

export type Col = Record<string, number>
/** Un puesto de la tabla de personal. fijo y monto en S/ al mes; val de % como fracción. */
export type Puesto = {
  cargo: string; nombre?: string; fijo: number; tipo: 'ninguno' | 'pctMB' | 'pctPrima' | 'pctFijo' | 'monto'; val: number
  desde: number; hasta: number
  /** a dónde va el costo: 'mc' margen de contribución del negocio, 'gg' gasto general (valores antiguos '1'…'4') */
  nivel?: string
  /** FU-003: sede del puesto ('' = General) */ sedeA?: string; pSede?: string; pDesde?: number; pResto?: number; rep?: 'auto' | Record<string, number>
}
/** Base nacional (12 meses) para la hoja de línea y el prorrateo */
export type BaseNac = { u: number[]; venta: number[]; mb: number[]; prima: Record<string, number[]>; partes: [string, number[]][] }
export type Datos = {
  P: Record<string, number>; M: Record<string, number[]>; S?: Record<string, number[]>; C?: Col[]
  /** tabla de personal (se guarda) */
  T?: Puesto[]
  /** facturación de cada marca de la sede, para el reparto (no se guarda) */
  V?: { marca: string; venta: number[] }[]
  /** base nacional para la hoja de línea (no se guarda) */
  B?: BaseNac
  /** FU-001 sede: columnas de cada hoja de marca de la sede (no se guarda) */
  X?: { marca: string; cols: Col[]; ifeMb?: number[] }[]
  /** FU-007-S: facturación de cada línea que comparte el local de la sede (no se guarda) */
  LN?: { linea: string; nombre: string; fact: number[] }[]
  /** FU-002 sede: hojas de Repuestos, Taller y PyP de cada marca de la sede (no se guarda) */
  PV?: { marca: string; subs: { sub: string; cols: Col[] }[] }[]
  /** FU-001 sede: gastos del consolidado de IF&E de la sede, 12 meses (no se guarda) */
  IG?: number[]
  /** FU-003: agrupaciones y conceptos que arma cada área (se guarda) */
  G?: { id: string; n: string; c: { id: string; n: string; s?: string }[] }[]
  /** FU-003 total: nombres de las áreas y de las agrupaciones de conceptos (no se guarda) */
  A?: { areas: { id: string; n: string }[]; grupos: { id: string; n: string }[] }
}
// [id, rubro, tipo, fila Excel, supuesto, extra]
export type Sup = { k: string; f: 'pct' | 'num' | 'num1'; e?: number; note?: string }
export type Extra = Record<string, unknown> & {
  m?: string; int?: number; dec?: number; pct?: number; ind?: number; src?: string; sum?: number
  ife?: number; cls?: string; inp?: number; onlyInd?: number; onlyInt?: number; l2?: number; link?: number; note?: string
  sumTxt?: string; ctl?: number
}
export type Fila = [string, string, string, number?, (Sup | null)?, Extra?]

/** Alcance de una hoja: por sede × marca, consolidado de sede, Canal Corporativo, gastos de línea o total sin sede. */
export type Alcance = 'marca' | 'sede' | 'corp' | 'total' | 'linea' | 'area' | 'conceptos' | 'mis' | `n-${string}`
export interface HojaDef { id: string; nombre: string; alcance: Alcance; descripcion: string; /** sedes donde existe la hoja (por defecto, las del formato) */ sedes?: string[] }
export interface FormatoDef {
  id: 'FU-001' | 'FU-001-A' | 'FU-001-B' | 'FU-002' | 'FU-003' | 'FU-004-S' | 'FU-006-L' | 'FU-005-C' | 'FU-007-S' | 'FU-008-N'
  nombre: string
  linea: 'unidades' | 'ife' | 'marketing' | 'posventa' | 'seminuevos' | 'lubricantes' | 'empresa' | 'sedeint' | 'negocio' | 'corporativo'
  /** sedes donde existe el formato (por defecto todas) */
  sedes?: string[]
  hojas: HojaDef[]
  ejemplo: (hoja: string) => Datos
  filas: (hoja: string, d?: Datos) => Fila[]
  calcular: (hoja: string, d: Datos, ife: boolean) => Col[]
  nivel: (f: Fila) => 1 | 2 | 3
  /** fila tipo 'p': valor a mostrar */
  pct: (f: Fila, c: Col) => number
  kpis: (hoja: string) => [string, string, 'money' | 'int' | 'pct'][]
  /** hojas de solo lectura que se calculan sumando otras (no se guardan) */
  calculada?: (hoja: string) => boolean
  /** hojas con tabla de personal */
  tablaPersonal?: (hoja: string) => boolean
  /** vista acumulada (enero hasta cada mes), para las hojas que la tienen */
  acumular?: (hoja: string, cols: Col[]) => Col[] | null
}

const copia = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
const trece = (v: number) => Array(13).fill(v)

// ───────── FU-001 ─────────
function calcular001(_h: string, d: Datos, ife: boolean): Col[] {
  const cols: Col[] = []
  for (let c = 0; c < 13; c++) {
    const m: Record<string, number> = {}
    for (const k in d.M) m[k] = Number(d.M[k][c]) || 0
    cols.push(computeCol(d.P, m, ife) as unknown as Col)
  }
  const meses = cols.slice(0, 12), yr: Col = {}
  for (const k in meses[0]) yr[k] = meses.reduce((a, r) => a + (r[k] || 0), 0)
  yr.hc = yr.hc / 12
  return [...meses, yr, cols[12]]
}

const FU001: FormatoDef = {
  id: 'FU-001', nombre: 'Unidades', linea: 'unidades',
  hojas: [
    { id: 'marca', nombre: 'Por sede × marca', alcance: 'marca', descripcion: 'Una hoja por cada marca en cada sede. Solo se llenan las celdas amarillas.' },
    { id: 'mis', nombre: 'Mis marcas', alcance: 'mis', descripcion: 'Suma de tus hojas de marca en la sede, solo lectura: por mes (todas tus marcas juntas) o por marca (valores del año). No incluye los gastos comunes de la sede.' },
    { id: 'sede', nombre: 'Consolidado por sede', alcance: 'sede', descripcion: 'Lo llena el jefe de sede. Suma las hojas de marca de la sede; con el check Integrado resta los gastos de IF&E de la sede; abajo van los gastos propios de la sede (personal de sede, alquileres, servicios, gestión, impuestos, seguros y honorarios) hasta la utilidad de la sede. Los gastos de la sede se reparten a las marcas por su facturación de vehículos y los de IF&E según el margen de IF&E de cada marca, igual que en el Resumen (criterios provisionales). La depreciación va al esquema de empresa.' },
  ],
  ejemplo: (h) => {
    if (h === 'sede') return copia(XU as Datos)
    const M: Record<string, number[]> = {}
    for (const k in XL.M) M[k] = trece((XL.M as Record<string, number>)[k])
    return { P: copia(XL.P), M }
  },
  filas: (h, d) => (h === 'sede' ? rowsSede((d?.X ?? []).map((m) => m.marca)) : FILAS001) as Fila[],
  calcular: (h, d, ife) => h === 'mis' ? (d.C ?? []) : h === 'sede' ? computeSede(d, d.X ?? [], d.IG ?? []) as unknown as Col[] : calcular001(h, d, ife),
  calculada: (h) => h === 'mis',
  tablaPersonal: (h) => h === 'sede',
  nivel: ([id, , t, , , ex = {}]) => (t === 's' || id === 'u' || id === 'venta') ? 1 : ex.l2 ? 2 : (ex.ind || t === 'po') ? 3 : 2,
  pct: ([id, , , , , ex = {}], c) => ex.part ? c[id] : c[id] / c.venta,
  kpis: (h) => h === 'sede' ? [['Unidades 2027', 'u', 'int'], ['Margen de las marcas', 'cneg', 'money'], ['Gastos de la sede', 'gsede', 'money'], ['MC de la sede 2027', 'usede', 'money']] : [['Unidades 2027', 'u', 'int'], ['Venta 2027', 'venta', 'money'], ['MB 3', 'mb3', 'money'], ['Gastos de operación', 'gop', 'money'], ['Margen de contribución (MC)', 'mc', 'money']],
}

// ───────── FU-001-A ─────────
const FU001A: FormatoDef = {
  id: 'FU-001-A', nombre: 'IF&E', linea: 'ife',
  hojas: [
    { id: 'marca', nombre: 'Por marca', alcance: 'marca', descripcion: 'Una hoja por cada marca en cada sede. Llega hasta el margen bruto; los gastos se cargan una sola vez en la hoja de la sede.' },
    { id: 'sede', nombre: 'Consolidado por sede', alcance: 'sede', descripcion: 'La parte comercial es la suma de las hojas de marca de la sede. Aquí se cargan todos los gastos de F&I de la sede y sale el margen de contribución.' },
    { id: 'corp', nombre: 'Corporativo', alcance: 'corp', descripcion: 'Hoja completa hasta el margen de contribución, sin sede ni marca. Todo el resultado va a FU-005-C.' },
    { id: 'linea', nombre: 'Gastos de línea', alcance: 'linea', descripcion: 'Gastos que no son de ninguna sede ni del Canal Corporativo: el personal de la línea a nivel nacional (con su tabla de personal), operación, oficina y representación. Las comisiones se calculan sobre el MB IF&E nacional. En el Total se restan aparte y se prorratean a cada sede y al Corporativo por su facturación de vehículos.' },
    { id: 'total', nombre: 'Total línea IF&E', alcance: 'total', descripcion: 'Toda la línea transversal: suma cada sede (sus marcas más sus gastos) y el Corporativo. Solo lectura; se recalcula con lo que llenan las demás hojas. Resta los gastos de línea y muestra su prorrateo. Abajo, el cuadre: por sede y por marca se llega al mismo total.' },
  ],
  ejemplo: (h) => h === 'total' ? { P: {}, M: {} } : copia((XA as Record<string, Datos>)[h]),
  filas: (h) => (h === 'total' ? rowsTotalA() : h === 'linea' ? rowsLinea() : rowsA(h)) as Fila[],
  calcular: (h, d, ife) => {
    if (h === 'total') return d.C ?? []
    if (h === 'linea') return d.B ? lineaA(d, d.B) as unknown as Col[] : []
    const c = columnsA(h, d, ife) as unknown as Col[]
    return h === 'sede' ? conPlanSede(c, d.T ?? [], d.P, ife) as unknown as Col[] : c
  },
  tablaPersonal: (h) => h === 'sede' || h === 'linea',
  calculada: (h) => h === 'total',
  acumular: (h, cols) => h === 'total' ? acumularA(cols) as unknown as Col[] : null,
  nivel: ([id, , t, , , ex = {}]) => (t === 's' || ['u', 'venta', 'IF', 'equip', 'mb', 'gastos', 'mc', 'glin', 'cont', 'prima'].includes(id)) ? 1 : (t === 'g' || ex.l2 || ex.link) ? 2 : 3,
  pct: ([id], c) => c[id],
  kpis: (h) => h === 'marca'
    ? [['Unidades 2027', 'u', 'int'], ['Intermediación', 'IF', 'money'], ['Equipamiento · margen', 'equip', 'money'], ['MB IF&E 2027', 'mb', 'money']]
    : h === 'linea' ? [['MB IF&E nacional', 'mb', 'money'], ['Personal de línea', 'personal', 'money'], ['Gastos de línea 2027', 'glin', 'money']]
    : h === 'total' ? [['Unidades 2027', 'u', 'int'], ['MC sedes + Corporativo', 'mc', 'money'], ['Gastos de línea', 'glin', 'money'], ['Contribución línea IF&E', 'cont', 'money']]
    : [['Unidades 2027', 'u', 'int'], ['MB IF&E', 'mb', 'money'], ['Gastos propios', 'gastos', 'money'], ['MC IF&E 2027', 'mc', 'money']],
}

// ───────── FU-001-B ─────────
const FU001B: FormatoDef = {
  id: 'FU-001-B', nombre: 'Marketing', linea: 'marketing',
  hojas: [
    { id: 'marca', nombre: 'Por sede × marca', alcance: 'marca', descripcion: 'Gasto de marketing y recobro de la marca, mes a mes. Pasan a las filas 55 y 56 de FU-001 de esa sede y marca.' },
    { id: 'corp', nombre: 'Canal Corporativo', alcance: 'corp', descripcion: 'Gasto de marketing del Canal Corporativo (ventas a empresas y flotas), mes a mes, en una sola bolsa: el canal no se separa por marcas. El neto (gasto + recobro + kit) se descuenta en la hoja del Canal Corporativo (FU-005-C), a nivel de operación; no entra al Marketing total.' },
    { id: 'total', nombre: 'Marketing total', alcance: 'total', descripcion: 'Suma el neto de todas las sedes y marcas y carga una sola vez los gastos del área de marketing, que van a FU-003. El personal del área se carga en la tabla de personal de abajo.' },
    { id: 'fin', nombre: 'Financiamiento', alcance: 'marca', descripcion: 'Gasto de marketing de intermediación financiera por sede y marca, mes a mes. Se suma a los gastos del consolidado de IF&E de la sede (fila «Marketing de financiamiento»).' },
    { id: 'acc', nombre: 'Accesorios', alcance: 'marca', descripcion: 'Gasto de marketing de accesorios por sede y marca, mes a mes. Se suma a los gastos del consolidado de IF&E de la sede (fila «Marketing de accesorios»).' },
    { id: 'semi', nombre: 'Seminuevos', alcance: 'sede', sedes: ['AREQUIPA'], descripcion: 'Gasto de marketing de Seminuevos, mes a mes. Se suma al marketing de la hoja de Seminuevos (FU-004-S), aparte del % del MB 1.' },
    { id: 'posv', nombre: 'Posventa', alcance: 'marca', sedes: ['AREQUIPA', 'CUSCO', 'ICA', 'JULIACA'], descripcion: 'Gasto de marketing de Posventa por sede y marca (Repuestos, Taller y PyP juntos), mes a mes. Se reparte entre los tres según su facturación y se suma a su marketing (FU-002), aparte de «Publicidad».' },
  ],
  ejemplo: (h) => copia((XB as Record<string, Datos>)[h]),
  filas: (h) => rowsB(h) as Fila[],
  calcular: (h, d) => h === 'total' ? conPlanB(columnsB(h, d), d.T ?? [], d.P) as unknown as Col[] : columnsB(h, d) as unknown as Col[],
  tablaPersonal: (h) => h === 'total',
  nivel: ([id, , t, , , ex = {}]) => (t === 's' || ['gas', 'rec', 'neto', 'area', 'total'].includes(id)) ? 1 : (t === 'g' || ex.link) ? 2 : 3,
  pct: ([id], c) => c[id],
  kpis: (h) => ['fin', 'acc', 'semi', 'posv'].includes(h) ? [['Gasto de marketing 2027', 'gas', 'money'], ['Ingresos del negocio 2027', 'refIng', 'money'], ['Gasto sobre ingresos', 'pctIng', 'pct']] : h === 'marca' || h === 'corp'
    ? [['Gasto de marketing 2027', 'gas', 'money'], ['Recobro de marca 2027', 'rec', 'money'], ['Neto de la marca 2027', 'neto', 'money']]
    : [['Neto de las marcas', 'neto', 'money'], ['Gastos del área', 'area', 'money'], ['Marketing total 2027', 'total', 'money']],
}

// ───────── FU-004-S ─────────
const FU004S: FormatoDef = {
  id: 'FU-004-S', nombre: 'Seminuevos', linea: 'seminuevos', sedes: ['AREQUIPA'],
  hojas: [
    { id: 'sede', nombre: 'Seminuevos de la sede', alcance: 'sede', descripcion: 'Una sola hoja por sede (en 2027 solo Arequipa): venta de seminuevos, alquileres vehiculares, gastos de operación, gastos propios de la sede y su tabla de personal, hasta la utilidad de Seminuevos.' },
  ],
  ejemplo: () => copia(XS as Datos),
  filas: () => rowsS() as Fila[],
  calcular: (_h, d) => computeS(d) as unknown as Col[],
  tablaPersonal: () => true,
  nivel: ([id, , t, , , ex = {}]) => (t === 's' || ['u', 'venta'].includes(id)) ? 1 : (t === 'g' || ex.l2) ? 2 : 3,
  pct: ([id], c) => c[id] / c.venta,
  kpis: () => [['Unidades 2027', 'u', 'int'], ['Venta 2027', 'venta', 'money'], ['MB 3', 'mb3', 'money'], ['Margen directo', 'mc', 'money'], ['MC · Seminuevos', 'usede', 'money']],
}

// ───────── FU-006-L ─────────
const FU006L: FormatoDef = {
  id: 'FU-006-L', nombre: 'Lubricantes', linea: 'lubricantes',
  hojas: [
    { id: 'total', nombre: 'Lubricantes · nacional', alcance: 'total', descripcion: 'Una sola hoja nacional, un solo negocio (sin sedes): volumen y facturación, MB 1 (con el flete de compra T1) a MB 3, y todos los gastos del negocio, con los mismos grupos que Unidades, Posventa y Seminuevos (cargas del personal, marketing, gestión de tienda, gastos financieros, gastos de representación, alquileres, servicios básicos y depreciación), hasta el margen de contribución. Los gastos generales los reparte el Resumen. Ingresos en positivo; costos y gastos en negativo.' },
  ],
  ejemplo: () => copia(XLUB as Datos),
  filas: () => rowsL() as Fila[],
  calcular: (_h, d) => computeL(d) as unknown as Col[],
  nivel: ([, , t]) => t === 's' ? 1 : t === 'g' ? 2 : 3,
  pct: ([id], c) => c[id] / c.fact,
  kpis: () => [['Barriles 2027', 'barr', 'int'], ['Facturación bruta', 'fact', 'money'], ['MB 3', 'mb3', 'money'], ['Gastos del negocio', 'gop', 'money'], ['Margen de contribución (MC)', 'mc', 'money']],
}

// ───────── FU-002 ─────────
const FU002: FormatoDef = {
  id: 'FU-002', nombre: 'Posventa', linea: 'posventa', sedes: ['AREQUIPA', 'CUSCO', 'ICA', 'JULIACA'],
  hojas: [
    { id: 'rep', nombre: 'Repuestos', alcance: 'marca', descripcion: 'Repuestos de la marca en la sede: facturación, costo y márgenes MB 1 a MB 3, gastos directos hasta el margen de contribución y gastos indirectos hasta el resultado operativo neto. Gastos en negativo.' },
    { id: 'taller', nombre: 'Taller', alcance: 'marca', descripcion: 'Taller de la marca en la sede, sin planchado y pintura: pasos vehiculares, facturación, márgenes, gastos directos y gastos indirectos hasta el resultado operativo neto. Gastos en negativo.' },
    { id: 'pyp', nombre: 'PyP', alcance: 'marca', descripcion: 'Planchado y pintura de la marca en la sede: facturación, márgenes, gastos directos y gastos indirectos hasta el resultado operativo neto. Gastos en negativo.' },
    { id: 'sede', nombre: 'Consolidado por sede', alcance: 'sede', descripcion: 'Suma Repuestos, Taller y PyP de todas las marcas de la sede. Abajo van los gastos de Posventa en la sede que no son de una marca: la tabla de personal (jefe de Posventa, personal compartido) y las filas de cargo directo, en blanco si no hay. Se reparten a cada marca por su facturación de Posventa y, dentro de la marca, a Repuestos, Taller y PyP por facturación. Los gastos del local (luz, vigilancia, alquiler) van a la sede integral.' },
  ],
  ejemplo: (h) => copia((h === 'sede' ? X002S : X002) as Datos),
  filas: (h, d) => (h === 'sede' ? rowsSede002((d?.PV ?? []).map((m) => m.marca)) : rows002()) as Fila[],
  calcular: (h, d) => (h === 'sede' ? computeSede002(d, d.PV ?? []) : compute002(d)) as unknown as Col[],
  tablaPersonal: (h) => h === 'sede',
  nivel: ([, , t]) => t === 's' ? 1 : t === 'g' ? 2 : 3,
  pct: ([id, , , , , ex = {}], c) => ex.part ? c[id] : c[id] / c.fact,
  kpis: (h) => h === 'sede' ? [['Facturación 2027', 'fact', 'money'], ['MC de las marcas', 'ron', 'money'], ['Gastos de Posventa en la sede', 'gsede', 'money'], ['MC de Posventa en la sede', 'usede', 'money']] : [h === 'taller' ? ['Pasos vehiculares', 'pasos', 'int'] : ['MB 1 · Transacción', 'mb1', 'money'], ['Facturación', 'fact', 'money'], ['MB 3', 'mb3', 'money'], ['Margen directo', 'mc', 'money'], ['Margen de contribución (MC)', 'ron', 'money']],
}

// ───────── FU-003 ─────────
function filasTotal003(d?: Datos): Fila[] {
  const A = d?.A ?? { areas: [], grupos: [] }
  return [
    ['', 'Resultado de los negocios', 'sec'],
    ['ro', 'MC de los negocios antes del área de marketing · sedes, Seminuevos, Lubricantes y Canal Corporativo', 's', undefined, null, { src: 'Resumen' }],
    ['mkt', 'Marketing · gastos del área (FU-001-B)', 'c', undefined, null, { ind: 1, src: 'FU-001-B' }],
    ['ro2', 'Margen de contribución (MC) de la empresa', 's', undefined, null, { cls: 'mc' }],
    ['', 'Gastos generales · áreas de backoffice', 'sec'],
    ...(A.areas.length ? A.areas.map((a) => ['a@' + a.id, a.n, 'c', undefined, null, { ind: 1 }] as Fila) : [['est0', 'Aún no hay hojas de área guardadas', 'c', undefined, null, { ind: 1 }] as Fila]),
    ['est', 'Total áreas de backoffice', 's', undefined, null, { cls: 'gop' }],
    ['', 'Gastos generales · conceptos de empresa', 'sec'],
    ['cfix', 'Exposición al tipo de cambio', 'c', undefined, null, { ind: 1 }],
    ...A.grupos.map((g) => ['g_' + g.id, g.n, 'c', undefined, null, { ind: 1 }] as Fila),
    ['con', 'Total conceptos e inversiones', 's', undefined, null, { cls: 'gop' }],
    ['ron', 'Resultado operativo neto (RON)', 's', undefined, null, { cls: 'mc' }],
    ['part', '(−) Participación de trabajadores · 8 %', 'c', undefined, null, { ind: 1, note: 'Solo si el RON del año es positivo' }],
    ['ir', '(−) Impuesto a la renta · 29.5 % del saldo', 'c', undefined, null, { ind: 1, note: 'Sobre (RON − participación)' }],
    ['rej', 'Resultado del ejercicio', 's', undefined, null, { cls: 'mc' }],
  ]
}
const FU003: FormatoDef = {
  id: 'FU-003', nombre: 'Estructura', linea: 'empresa',
  hojas: [
    { id: 'area', nombre: 'Por área', alcance: 'area', descripcion: 'Una hoja por cada área de backoffice. Personal sale siempre (de la tabla de personal); las demás agrupaciones y conceptos los arma el área con «Agregar agrupación» y «Agregar concepto». Montos del mes en US$: siempre restan.' },
    { id: 'conceptos', nombre: 'Conceptos de empresa', alcance: 'conceptos', descripcion: 'Lo que no pertenece a un área ni a un negocio: exposición al tipo de cambio (solo en la vista en soles) e inversiones corporativas, un proyecto por concepto. Las provisiones (stock, scrap, cobranza dudosa), los financieros y la carta fianza van en Gastos del negocio de cada línea. Solo administración.' },
    { id: 'total', nombre: 'Total y RON', alcance: 'total', descripcion: 'Calculada: MC de la empresa (Resumen) menos los gastos generales (áreas de backoffice y conceptos de empresa) = RON; luego participación de trabajadores (8 %) e impuesto a la renta (29.5 % del saldo) = resultado del ejercicio. En el Resumen, los gastos generales se reparten por facturación a todas las líneas, marcas y sedes.' },
  ],
  ejemplo: (h) => ejemplo003(h),
  filas: (h, d) => h === 'total' ? filasTotal003(d) : filas003(h, d),
  calcular: (h, d) => h === 'total' ? (d.C ?? []) : calcular003(h, d),
  calculada: (h) => h === 'total',
  tablaPersonal: (h) => h === 'area',
  nivel: ([, , t]) => t === 's' ? 1 : 3,
  pct: ([id], c) => c[id] / (c.ro2 || 1),
  kpis: (h) => h === 'total'
    ? [['MC de la empresa', 'ro2', 'money'], ['Gastos generales', 'estc', 'money'], ['RON', 'ron', 'money'], ['Resultado del ejercicio', 'rej', 'money']]
    : h === 'area' ? [['Headcount promedio', 'hc', 'int'], ['Personal', 'pers', 'money'], ['Total del área', 'total', 'money']]
    : [['Tipo de cambio', 'cfix', 'money'], ['Total conceptos e inversiones', 'total', 'money']],
}

// ───────── FU-007-S ─────────
const FU007S: FormatoDef = {
  id: 'FU-007-S', nombre: 'Sede integral', linea: 'sedeint', sedes: ['AREQUIPA', 'CUSCO', 'JULIACA', 'ICA', 'TRUJILLO', 'PIURA'],
  hojas: [
    { id: 'sede', nombre: 'Sede integral', alcance: 'sede', descripcion: 'Una hoja por sede con los costos comunes del local: alquiler, depreciación del local, reparación, luz, agua, teléfono, vigilancia, limpieza, arbitrios y seguros, más el personal compartido (jefe de sede y otros) en la tabla de personal. Se restan una sola vez en la sede y llevan al RO de la sede. Participan Unidades, IF&E y Posventa; Seminuevos, Canal Corporativo y Lubricantes cargan sus propios costos de local. Abajo, el reparto de referencia por facturación (vista tradicional).' },
  ],
  ejemplo: () => copia(XSI as Datos),
  filas: (_h, d) => rowsSI((d?.LN ?? []).map((l) => [l.linea, l.nombre])) as Fila[],
  calcular: (_h, d) => computeSI(d, d.LN ?? []) as unknown as Col[],
  tablaPersonal: () => true,
  nivel: ([, , t]) => t === 's' ? 1 : t === 'g' ? 2 : 3,
  pct: ([id, , , , , ex = {}], c) => ex.part ? c[id] : c[id] / (c.fact || 1),
  kpis: () => [['Facturación de las líneas', 'fact', 'money'], ['Personal compartido', 'plan', 'money'], ['Gastos de la sede integral', 'gsi', 'money']],
}

// ───────── FU-008-N ─────────
/** Negocios con hoja de «Gastos del negocio» (IF&E ya tiene su hoja «Gastos de línea» en FU-001-A): [alcance, nombre, negocio del Resumen] */
export const NEGOCIOS_N: [string, string, string][] = [['n-unidades', 'Unidades', 'unidades'], ['n-posv', 'Posventa', 'posv'], ['n-semi', 'Seminuevos', 'semi'], ['n-lub', 'Lubricantes', 'lub'], ['n-corp', 'Canal Corporativo', 'corp']]
const ejemploN = (): Datos => ({ P: { tc: 3.4, lab: 0.4, eq: 55 }, M: {}, T: [], G: [
  { id: 'fin', n: 'Financieros', c: [{ id: 'c_fianza', n: 'Carta fianza' }, { id: 'c_banc', n: 'Gastos bancarios e intereses' }] },
  { id: 'prov', n: 'Provisiones', c: [{ id: 'c_stock', n: 'Desvalorización de existencias (stock)' }, { id: 'c_scrap', n: 'Scrap' }, { id: 'c_cob', n: 'Cobranza dudosa' }] },
  { id: 'inv', n: 'Inversiones del negocio', c: [] },
  { id: 'otros', n: 'Otros gastos del negocio', c: [{ id: 'c_viaj', n: 'Viajes y representación' }] }] })
const FU008N: FormatoDef = {
  id: 'FU-008-N', nombre: 'Gastos del negocio', linea: 'negocio',
  hojas: NEGOCIOS_N.map(([k, n]) => ({ id: k, nombre: n, alcance: k as Alcance,
    descripcion: `Gastos nacionales de ${n} (entran a su margen de contribución): no son de una sede ni de una marca. Personal del negocio en la tabla de personal (gerente, jefes multisede, analistas), financieros (carta fianza, bancos), provisiones (stock, scrap, cobranza dudosa), inversiones del negocio y otros. Las agrupaciones y conceptos se arman libremente. Montos del mes en US$: siempre restan.` })),
  ejemplo: () => ejemploN(),
  filas: (_h, d) => filas003('area', d).map((f) => f[0] === 'total' ? ['total', 'Total de gastos del negocio', 's', undefined, null, { cls: 'mc' }] as Fila : f),
  calcular: (_h, d) => calcular003('area', d),
  tablaPersonal: () => true,
  nivel: ([, , t]) => t === 's' ? 1 : 3,
  pct: () => 0,
  kpis: () => [['Headcount promedio', 'hc', 'int'], ['Personal', 'pers', 'money'], ['Total de gastos del negocio', 'total', 'money']],
}

// ───────── FU-005-C ─────────
const FU005C: FormatoDef = {
  id: 'FU-005-C', nombre: 'Canal Corporativo', linea: 'corporativo',
  hojas: [
    { id: 'total', nombre: 'Canal Corporativo', alcance: 'total', descripcion: 'Venta de vehículos a empresas y flotas: una sola hoja nacional (el canal es una sede propia). Unidades por subcanal (Renting, Corporativo y Camiones) × ticket = facturación; × margen = MB. Gastos directos fijos (personal en la tabla de personal, pasajes, viajes, placas, servicios, licencias, publicidad) y variables (comisiones con su costo laboral, PDI, accesorios, inmatriculación), más el marketing del canal (FU-001-B), hasta el margen de contribución. El IF&E del canal va en FU-001-A «Canal Corporativo».' },
  ],
  ejemplo: () => copia(XC as Datos),
  filas: () => rowsC() as Fila[],
  calcular: (_h, d) => computeC(d) as unknown as Col[],
  tablaPersonal: () => true,
  nivel: ([id, , t, , , ex = {}]) => (t === 's' || ['u', 'venta', 'mb', 'mc'].includes(id)) ? 1 : ex.ind ? 3 : 2,
  pct: ([id], c) => c[id] / (c.venta || 1),
  kpis: () => [['Unidades 2027', 'u', 'int'], ['Facturación 2027', 'venta', 'money'], ['Margen bruto', 'mb', 'money'], ['Margen de contribución (MC)', 'mc', 'money']],
}

export const FORMATOS: FormatoDef[] = [FU001, FU001A, FU001B, FU002, FU003, FU004S, FU005C, FU006L, FU007S, FU008N]

// ───────── Enlaces entre formatos ─────────
const SUMA13 = (arrs: number[][]) => Array.from({ length: 13 }, (_, i) => arrs.reduce((a, x) => a + (x[i] || 0), 0))
/** columnas [12 meses, año, histórico] → arreglo de 13 (12 meses + histórico) */
const a13 = (cols: Col[], k: string) => [...cols.slice(0, 12).map((c) => c[k] || 0), cols[13][k] || 0]

/** FU-001-A sede: la parte comercial es la suma de las hojas de marca de la sede. */
export function sumaMarcasA(hojasMarca: Datos[], ife: boolean): Record<string, number[]> {
  const cols = hojasMarca.map((d) => columnsA('marca', d, ife) as unknown as Col[])
  const S: Record<string, number[]> = {}
  ;(LEAF as string[]).forEach((k) => { S[k] = SUMA13(cols.map((c) => a13(c, k))) })
  return S
}
/** FU-001-B total: gasto y recobro de todas las hojas por sede × marca. */
export function sumaMarcasB(hojasMarca: Datos[]): Record<string, number[]> {
  const cols = hojasMarca.map((d) => columnsB('marca', d) as unknown as Col[])
  return { gas: SUMA13(cols.map((c) => a13(c, 'gas'))), rec: SUMA13(cols.map((c) => a13(c, 'rec'))), kit: SUMA13(cols.map((c) => a13(c, 'kit'))) }
}
/** FU-001: intermediación y equipamiento llegan de FU-001-A; marketing y recobro de FU-001-B. */
export function enlacesHacia001(a: Datos | null, b: Datos | null, ife: boolean): Record<string, number[]> {
  const out: Record<string, number[]> = {}
  if (a) {
    const c = columnsA('marca', a, ife) as unknown as Col[]
    for (const k of ['IF', 'gpsP', 'mokP', 'glpP', 'accP', 'gpsN', 'mokN', 'glpN', 'accN']) out[k] = a13(c, k)
  }
  if (b) {
    const c = columnsB('marca', b) as unknown as Col[]
    out.mktG = a13(c, 'gas'); out.recM = a13(c, 'rec'); out.kitM = a13(c, 'kit')
  }
  return out
}

type Sedes = { sede: string; datos: Datos }[]
type Marcas = { marca: string; datos: Datos }[]
/** Suma de sedes (Σ marcas + gastos + tabla de personal) y Corporativo, y la base nacional para la hoja de línea. */
function nacionalA(sedes: Sedes, corp: Datos | null, marcas: Marcas, ife: boolean) {
  const sc = sedes.map((s) => ({ sede: s.sede, cols: conPlanSede(columnsA('sede', s.datos, ife), s.datos.T ?? [], s.datos.P, ife) }))
  const cc = corp ? columnsA('corp', corp, ife) : null
  const T = totalA(sc, cc, marcas.map((m) => ({ marca: m.marca, cols: columnsA('marca', m.datos, ife) })))
  return { T, B: baseLineaA(T, sc, cc) as BaseNac }
}
/** Base nacional para la hoja «Gastos de línea». */
export function baseNacionalA(sedes: Sedes, corp: Datos | null, marcas: Marcas, ife: boolean): BaseNac {
  return nacionalA(sedes, corp, marcas, ife).B
}
/** FU-001-A total: cada sede y el Corporativo, menos los gastos de línea, con el prorrateo y el cuadre por sede y marca. */
export function totalLineaA(sedes: Sedes, corp: Datos | null, marcas: Marcas, ife: boolean, linea: Datos | null): Col[] {
  const { T, B } = nacionalA(sedes, corp, marcas, ife)
  const L = lineaA(linea ?? copia((XA as Record<string, Datos>).linea), B)
  return aplicarLineaA(T, L, B) as unknown as Col[]
}
/** Facturación de vehículos de cada marca (12 meses), para repartir la tabla de personal de la sede. */
export function ventaMarcasA(marcas: Marcas, ife: boolean) {
  return marcas.map((m) => ({ marca: m.marca, venta: (columnsA('marca', m.datos, ife) as unknown as Col[]).slice(0, 12).map((c) => c.venta || 0) }))
}

// ───────── Marketing de otros negocios (FU-001-B) → IF&E, Seminuevos y Posventa ─────────
export type HojaFila = { hoja: string; sede: string; alcance: string; datos: Partial<Datos> | null }
/** Gasto mensual (13 posiciones, histórico en 0) de una hoja de marketing de negocio; siempre negativo. */
export function gasMktB(d: Partial<Datos> | null | undefined): number[] {
  const g = (d?.M?.gas ?? []) as number[]
  return [...Array.from({ length: 12 }, (_, i) => -Math.abs(Number(g[i]) || 0)), 0]
}
/** IF&E de la sede: marketing de financiamiento y de accesorios (Σ marcas de la sede). */
export function mktIfeSede(hojasB: HojaFila[], sede: string): { mktF: number[]; mktA: number[] } {
  const s = (h: string) => SUMA13(hojasB.filter((x) => x.hoja === h && x.sede === sede).map((x) => gasMktB(x.datos)))
  return { mktF: s('fin'), mktA: s('acc') }
}
/** Posventa: marketing de la marca repartido al subnegocio por su facturación del mes entre Repuestos, Taller y PyP. */
export function mktPosvSub(gas: number[], factSub: number[], factTodos: number[][]): number[] {
  return [...Array.from({ length: 12 }, (_, i) => {
    const t = factTodos.reduce((a, f) => a + (Number(f[i]) || 0), 0)
    return t ? gas[i] * (Number(factSub[i]) || 0) / t : gas[i] / factTodos.length
  }), 0]
}

// ───────── Posventa: hojas de Repuestos, Taller y PyP de una sede, para el consolidado ─────────
type HojaPv = { hoja: string; sede: string; alcance: string; datos: Partial<Datos> | null }
/** Columnas de cada hoja de Posventa de la sede (con su marketing de FU-001-B), agrupadas por marca. */
export function marcasPosventa(subs: HojaPv[], hojasB: HojaFila[], llenar: (d: Partial<Datos> | null) => Datos, orden: string[] = []) {
  const marcas = [...new Set(subs.filter((x) => ['rep', 'taller', 'pyp'].includes(x.hoja)).map((x) => x.alcance))]
    .sort((a, b) => (orden.indexOf(a) + 1 || 999) - (orden.indexOf(b) + 1 || 999))
  return marcas.map((marca) => {
    const delaMarca = subs.filter((x) => x.alcance === marca && ['rep', 'taller', 'pyp'].includes(x.hoja))
    const facts = delaMarca.map((y) => (y.datos?.M?.fact ?? []) as number[])
    const gas = gasMktB(hojasB.find((h) => h.hoja === 'posv' && h.sede === delaMarca[0]?.sede && h.alcance === marca)?.datos)
    return { marca, subs: delaMarca.map((x) => {
      const d = llenar(x.datos)
      d.M = { ...d.M, mktB: mktPosvSub(gas, (d.M.fact ?? []) as number[], facts) }
      return { sub: x.hoja, cols: compute002(d) as unknown as Col[] }
    }) }
  })
}

/** Neto del marketing del Canal Corporativo (FU-001-B hoja «corp»: gasto + recobro + kit), 13 posiciones con el histórico en 0. */
export function netoMktCorp(d: Partial<Datos> | null | undefined): number[] {
  if (!d?.M) return Array(13).fill(0)
  const c = columnsB('corp', { P: {}, M: { gas: Array(13).fill(0), rec: Array(13).fill(0), kit: Array(13).fill(0), ...d.M } }) as unknown as Col[]
  return [...c.slice(0, 12).map((x) => Number(x.neto) || 0), 0]
}
