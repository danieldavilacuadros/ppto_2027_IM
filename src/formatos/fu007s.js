// Motor de FU-007-S (Sede integral, nivel 2b de la cascada): una hoja por sede con los costos comunes del local
// (alquiler, depreciación del local, luz, agua, vigilancia, limpieza…) y el personal compartido (jefe de sede…).
// Entra al MC de la sede (estructura v2: todo gasto que no es general va al MC). Participan las líneas que comparten el local: Unidades, IF&E y Posventa. Seminuevos,
// Canal Corporativo y Lubricantes cargan sus propios costos de local y no participan.
// Reparto de referencia (vista tradicional): a cada línea por su facturación del mes.
/* eslint-disable */
import { costoPlan } from './personal.js';

// [id, rubro, grupo, nota]
export const GSI=[
  ['alq','Alquiler del local','localG','Edificaciones del local'],
  ['depr','Depreciación del local e instalaciones','localG','Solo activos del local; los equipos de una línea van en su línea'],
  ['mant','Reparación y mantenimiento del local','localG',''],
  ['elec','Electricidad','servG',''],
  ['agua','Agua','servG',''],
  ['tel','Teléfono fijo, internet y cable','servG',''],
  ['vig','Vigilancia','segG','Servicio de terceros'],
  ['limp','Limpieza','segG','Servicio de terceros'],
  ['arb','Arbitrios, predial e impuestos del local','impG',''],
  ['seg','Seguros del local','impG',''],
  ['otros','Otros gastos comunes de la sede','impG','']];
export const GRUPOS_SI=[['localG','Local'],['servG','Servicios básicos'],['segG','Seguridad y limpieza'],['impG','Impuestos, seguros y otros']];
/** Líneas que comparten el local de la sede y reciben su parte en la vista tradicional. */
export const LINEAS_SI=[['unidades','Unidades'],['ife','IF&E'],['posv','Posventa']];

export const XSI={P:{tc:3.4,lab:0.4},M:Object.fromEntries(GSI.map(([id])=>[id,Array(13).fill(0)])),T:[]};

/**
 * st: {P, M (filas GSI), T (personal compartido)} · lineas: [{linea, nombre, fact[12]}] facturación de cada línea en la sede.
 * Devuelve [12 meses, año, {}] con gsi (total, negativo) y el reparto part@linea, asig@linea.
 */
export function computeSI(st,lineas){
  const pc=costoPlan(st.T||[],{tc:st.P.tc}), out=[], ls=lineas||[];
  for(let i=0;i<12;i++){
    const r={}; r.plan=pc.tot[i];
    GSI.forEach(([id])=>r[id]=Number(st.M[id]&&st.M[id][i])||0);
    GRUPOS_SI.forEach(([g])=>r[g]=0); GSI.forEach(([id,,g])=>{r[g]+=r[id];});
    r.gpers=r.plan; r.gsi=r.gpers+GRUPOS_SI.reduce((a,[g])=>a+r[g],0);
    const ft=ls.reduce((a,l)=>a+(Number(l.fact[i])||0),0); r.fact=ft;
    ls.forEach(l=>{ const sh=ft?(Number(l.fact[i])||0)/ft:0; r['fact@'+l.linea]=Number(l.fact[i])||0; r['part@'+l.linea]=sh; r['asig@'+l.linea]=r.gsi*sh; });
    out.push(r);
  }
  const yr={}; for(const k in out[0]) if(!k.startsWith('part@')) yr[k]=out.reduce((a,r)=>a+(Number(r[k])||0),0);
  ls.forEach(l=>{ yr['part@'+l.linea]=yr.fact?yr['fact@'+l.linea]/yr.fact:0; });
  return [...out,yr,{}];
}
export function rowsSI(lineas){
  const R=[
    ['','Costos comunes del local · los carga el responsable de la sede','sec'],
    ['gpers','Personal compartido de la sede','g'],
    ['plan','Tabla de personal (jefe de sede, administración, caja…)','c',null,null,{ind:1,src:'Tabla de personal'}]];
  GRUPOS_SI.forEach(([g,n])=>{ R.push([g,n,'g']);
    GSI.filter(x=>x[2]===g).forEach(([id,lab,,note])=>R.push([id,lab,'in',null,null,Object.assign({ind:1,m:id},note?{note}:{})])); });
  R.push(['gsi','Gastos de la sede integral','s',null,null,{cls:'gop',note:'Se restan una sola vez en la sede y entran al MC de sus líneas, repartidos por facturación'}],
    ['','Reparto de referencia (vista tradicional) · por facturación de cada línea en la sede','sec'],
    ['fact','Facturación de las líneas que comparten el local','c',null,null,{src:'Resumen'}]);
  (lineas||[]).forEach(([l,n])=>{ R.push(['part@'+l,'Participación en la facturación · '+n,'p',null,null,{part:1}]);
    R.push(['asig@'+l,'Gastos de la sede integral asignados · '+n,'c',null,null,{ind:1}]); });
  return R;
}
