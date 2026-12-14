// Motor de FU-005-C (Canal Corporativo de vehículos): una sola hoja nacional, el canal es una sede propia con una
// operación. Base: Excel «PRESUPUESTO LIVIANOS Y CAMIONES 2027» (dic-2026) con lo acordado con Daniel el 14/12:
// el total de unidades incluye los camiones (PDI e inmatriculación también se les aplican) y el personal va en la tabla
// de personal con el factor de empresa (40 % + equipos), también sobre las comisiones.
// Subcanales: Renting, Corporativo (livianos) y Camiones. Montos en US$; gastos en negativo.
/* eslint-disable */
import { costoPlan } from './personal.js';
import { FACTORES } from './factores';

export const SUBC=[['R','Renting'],['C','Corporativo'],['K','Camiones']];
const R13=(a)=>[...Array(12).fill(a),0];
const IN_FIJ=[['pasajes','Pasajes'],['viajes','Gastos de viaje y representación'],['placas','Placas rotativas'],['servB','Servicios básicos'],['licTI','Licencias TI'],['publi','Publicidad']];
/** Ejemplo: valores del Excel del canal */
export const XC={P:{tc:3.4,lab:0.4,tkR:20000,tkC:21000,tkK:31500,mgR:0.02,mgC:0.035,mgK:0.05,pdi:9.5,accR:85,inm:110},
  M:{uR:[...Array(11).fill(28),27,0],uC:[...Array(11).fill(43),42,0],uK:R13(16),
     pasajes:R13(-500),viajes:R13(-625),placas:[-2200,...Array(12).fill(0)],servB:R13(0),licTI:R13(-27.12),
     publi:[-386,-386.4,-449.4,-480.9,-449.4,-512.4,-575.4,-449.4,-512.4,-575.4,-575.4,-417.9,0],comis:R13(-10470.59)},
  T:[]};
const neg=(v)=>-Math.abs(Number(v)||0);
function linea(P,m,plan){
  const r={};
  SUBC.forEach(([k])=>{ r['u'+k]=Number(m['u'+k])||0; r['v'+k]=r['u'+k]*(Number(P['tk'+k])||0); r['mb'+k]=r['v'+k]*(Number(P['mg'+k])||0); });
  r.u=r.uR+r.uC+r.uK; r.venta=r.vR+r.vC+r.vK; r.mb=r.mbR+r.mbC+r.mbK; r.costo=r.mb-r.venta;
  // gastos directos fijos
  r.plan=plan; IN_FIJ.forEach(([k])=>r[k]=neg(m[k]));
  r.gfij=r.plan+IN_FIJ.reduce((a,[k])=>a+r[k],0);
  // gastos directos variables
  r.comis=neg(m.comis); r.comLab=r.comis*FACTORES.lab;
  r.pdi=-(Number(P.pdi)||0)*r.u; r.acc=-(Number(P.accR)||0)*r.uR; r.inm=-(Number(P.inm)||0)*r.u;
  r.gvar=r.comis+r.comLab+r.pdi+r.acc+r.inm;
  // marketing del canal (FU-001-B «Canal Corporativo»: gasto + recobro + kit, llega enlazado)
  r.mkt=Number(m.mktC)||0;
  r.gastos=r.gfij+r.gvar+r.mkt; r.mc=r.mb+r.gastos;
  return r;
}
/** [12 meses, año, {}] */
export function computeC(st){
  const P=st.P, pc=costoPlan(st.T||[],{tc:P.tc}), out=[];
  for(let i=0;i<12;i++){ const m={}; for(const k in st.M) m[k]=st.M[k]&&st.M[k][i]; out.push(linea(P,m,pc.tot[i])); }
  const yr={}; for(const k in out[0]) yr[k]=out.reduce((a,r)=>a+(Number(r[k])||0),0);
  return [...out,yr,{}];
}
export function rowsC(){
  const R=[['','Volumen · unidades vendidas','sec']];
  SUBC.forEach(([k,n])=>R.push(['u'+k,n,'in',null,null,{m:'u'+k,int:1,ind:1}]));
  R.push(['u','Total de unidades','s',null,null,{int:1}],['','Facturación · unidades × ticket','sec']);
  SUBC.forEach(([k,n])=>R.push(['v'+k,n,'c',null,{k:'tk'+k,f:'num',e:1,note:'Ticket promedio US$ sin IGV'},{ind:1}]));
  R.push(['venta','Facturación','s'],['','Margen bruto · facturación × margen','sec']);
  SUBC.forEach(([k,n])=>R.push(['mb'+k,'Margen '+n,'c',null,{k:'mg'+k,f:'pct',e:1,note:'% sobre la facturación'},{ind:1}]));
  R.push(['mb','Margen bruto (MB)','s'],['mb','% sobre la facturación','p'],
    ['','Gastos directos fijos','sec'],
    ['plan','Personal del canal · tabla de personal','c',null,null,{ind:1,src:'Tabla de personal',note:'Sueldos fijos con el costo laboral y los equipos por persona (factores de empresa)'}]);
  IN_FIJ.forEach(([k,n])=>R.push([k,n,'in',null,null,{m:k,ind:1}]));
  R.push(['gfij','Total gastos directos fijos','s',null,null,{cls:'gop'}],
    ['','Gastos directos variables','sec'],
    ['comis','Comisiones','in',null,null,{m:'comis',ind:1,note:'Monto del mes en US$'}],
    ['comLab','Costo laboral de las comisiones','c',null,{k:'lab',f:'pct',e:1,note:'Factor de empresa sobre las comisiones'},{ind:1}],
    ['pdi','PDI','c',null,{k:'pdi',f:'num',e:1,note:'US$ por unidad (todas, incluidos camiones)'},{ind:1}],
    ['acc','Accesorios','c',null,{k:'accR',f:'num',e:1,note:'US$ por unidad de Renting'},{ind:1}],
    ['inm','Inmatriculación','c',null,{k:'inm',f:'num',e:1,note:'US$ por unidad (todas, incluidos camiones)'},{ind:1}],
    ['gvar','Total gastos directos variables','s',null,null,{cls:'gop'}],
    ['','Marketing del canal','sec'],
    ['mkt','Marketing · Canal Corporativo (FU-001-B)','c',null,null,{ind:1,src:'FU-001-B',note:'Gasto, recobro y kit de la hoja «Canal Corporativo» de Marketing'}],
    ['gastos','Gastos totales','s',null,null,{cls:'gop'}],
    ['mc','Margen de contribución (MC)','s',null,null,{cls:'mc'}],['mc','% sobre la facturación','p']);
  return R;
}
