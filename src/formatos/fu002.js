// Motor de FU-002 (Posventa): una hoja por sede × marca en cada subnegocio (Repuestos, Taller sin PyP, PyP).
// Base: «PPTO PV 2027 rev4», hoja PPTO TOT (26-nov-2026), reordenada como los demás formatos:
// pasos vehiculares → facturación → MB 1 → bonos → MB 3 → gastos directos → MC → gastos indirectos → resultado operativo neto.
// Montos en US$ (soles ÷ TC 3.4) y repartidos en 12 meses iguales; gastos y costo en negativo.
/* eslint-disable */
import { costoPlan } from './personal.js';
import { GS as GS_SEDE, GRUPOS as GRUPOS_SEDE } from './fu001sede.js';

// [id, rubro, grupo o bloque, fila del Excel original, nota]
export const IN002=[
  ['pasos','Pasos vehiculares','vol',3,'Solo en Taller'],
  ['fact','Facturación (ventas netas)','fact',8],
  ['costo','(−) Costo de ventas','costo',9,'En negativo'],
  ['bonos','(+) Bonos de marca','bonos',12],
  ['sueldos','Sueldos','pers',16],['salarios','Salarios','pers',17],['cts','CTS','pers',18],
  ['remVac','Rem. eventuales · vacaciones no gozadas y servicios extraordinarios','pers',19],
  ['remCap','Rem. eventuales · atención y capacitación','pers',20],['comis','Comisiones (rem. eventuales)','pers',47],
  ['servV','Servicios varios','serv',24],['placas','Trámite de placas e inscripción en RRPP','serv',25],['lavado','Lavado de unidades','serv',26],
  ['comExito','Comisión de éxito en venta de unidades','serv',27],['alin','Alineamiento y balanceo','serv',28],['placRot','Placas rotativas','serv',29],
  ['honor','Honorarios de asesores y otros','hon',21],['provCob','Provisión de cobranza dudosa','hon',22],['provVar','Provisiones varias','hon',23],
  ['telCel','Teléfono celular','tienda',30],['segV','Seguros varios','tienda',31],['segViaje','Seguro de término de viaje','tienda',32],
  ['utiles','Útiles de escritorio','tienda',33],['sumi','Suministros diversos','tienda',34],['gasPdi','Gasolina · PDI y administración','tienda',35],
  ['gasMkt','Gasolina · activaciones de marketing','tienda',36],['gasLub','Gasolina · lubricantes','tienda',37],['gasTd','Gasolina · test drive','tienda',38],
  ['gasPv','Gasolina · posventa','tienda',39],
  ['alq','Alquileres','alqG',40],
  ['publi','Publicidad','mkt',41],
  ['mktB','Marketing de Posventa (FU-001-B)','mkt',null,'Lo carga Marketing por sede y marca; se reparte entre Repuestos, Taller y PyP por facturación'],
  ['gBanc','Gastos bancarios','fin',42],['interes','Intereses de préstamos','fin',43],
  ['impLeg','Impuestos y gastos legales directos','imp',44],
  ['viajes','Gastos de viaje','repr',48],['gasViaje','Gasolina · viajes de administración','repr',49],['repres','Gastos de representación','repr',50],
  ['noSust','Gastos varios no sustentados','repr',51],
  ['depr','Depreciación','ind',58],['rmant','Reparación y mantenimiento','ind',59],['limpV','Limpieza y vigilancia','ind',60],['telFijo','Teléfono fijo','ind',61],
  ['inet','Internet','ind',62],['servAdm','Servicios administrativos','ind',63],['elec','Electricidad','ind',64],['agua','Agua','ind',65],['cable','Cable','ind',66],
  ['desval','Provisión por desvalorización de existencias','ind',67]];
const GRUPOS=[['pers','Cargas del personal'],['serv','Servicios de taller y unidades'],['hon','Honorarios y provisiones'],['tienda','Gestión de tienda'],
  ['alqG','Alquileres'],['mkt','Marketing'],['fin','Gastos financieros'],['imp','Impuestos y gastos legales'],['repr','Representación y viajes']];

/** Hoja vacía (los valores reales se precargan por sede, marca y subnegocio en la base) */
export const X002={P:{tc:3.4},M:Object.fromEntries(IN002.map(([k])=>[k,Array(13).fill(0)]))};

function linea(m){
  const r={}; IN002.forEach(([k])=>r[k]=Number(m[k])||0);
  const g=(dest)=>IN002.filter(x=>x[2]===dest).reduce((a,[k])=>a+r[k],0);
  r.tk=r.pasos?r.fact/r.pasos:0;
  r.mb1=r.fact+r.costo; r.mb3=r.mb1+r.bonos;
  GRUPOS.forEach(([gid])=>r[gid]=g(gid));
  r.gdir=GRUPOS.reduce((a,[gid])=>a+r[gid],0);
  r.mc=r.mb3+r.gdir; r.ind=g('ind'); r.ron=r.mc+r.ind;
  return r;
}
/** [12 meses, año, histórico] */
export function compute002(st){
  const col=i=>{const m={}; for(const k in st.M) m[k]=st.M[k]&&st.M[k][i]; return linea(m);};
  const months=Array.from({length:12},(_,i)=>col(i));
  const yr={}; for(const k in months[0]) yr[k]=months.reduce((a,r)=>a+(Number(r[k])||0),0);
  yr.tk=yr.pasos?yr.fact/yr.pasos:0;
  const hayH=Object.values(st.M).some(a=>a&&Number(a[12]));
  return [...months,yr,hayH?col(12):{}];
}
export function rows002(){
  const inp=(dest,ind)=>IN002.filter(x=>x[2]===dest).map(([k,lab,,x,note])=>[k,lab,'in',x,null,Object.assign({m:k},ind?{ind:1}:{},note?{note}:{})]);
  const grp=(gid,lab)=>[[gid,lab,'g'],...inp(gid,1)];
  return [
    ['','Volumen','sec'],
    ...inp('vol'),
    ['tk','Facturación por paso vehicular','c',null,null,{ind:1}],
    ['','Margen bruto','sec'],
    ...inp('fact'),...inp('costo'),
    ['mb1','MB 1 · Transacción','s',null],['mb1','% sobre la facturación','p'],
    ...inp('bonos'),
    ['mb3','MB 3 · Margen bruto total','s',14],['mb3','% sobre la facturación','p'],
    ['','Gastos directos de la línea','sec'],
    ...GRUPOS.flatMap(([gid,lab])=>grp(gid,lab)),
    ['gdir','Gastos directos de la línea','s',54,null,{cls:'gop'}],
    ['mc','Margen directo (antes de los gastos indirectos)','s',56],['mc','% sobre la facturación','p'],
    ['','Gastos indirectos','sec'],
    ...grp('ind','Gastos indirectos'),
    ['ron','Margen de contribución (MC)','s',70,null,{cls:'mc',note:'Todos los gastos de la línea, también los indirectos. Después del MC solo van los gastos generales (FU-003)'}],['ron','% sobre la facturación','p']];
}

// ───────── Consolidado de Posventa por sede (nivel 2a de la cascada) ─────────
// Suma Repuestos, Taller y PyP de todas las marcas de la sede y, abajo, los gastos de Posventa en la sede que no son de
// una marca: tabla de personal (jefe de Posventa, personal compartido) y filas de cargo directo (en blanco si no hay).
// Esos gastos se reparten a cada marca por su facturación de Posventa del mes (o con % a mano en cada puesto), y dentro
// de la marca a Repuestos, Taller y PyP por su facturación. Los gastos del local van a la sede integral.
export const SUBS002=[['rep','Repuestos'],['taller','Taller'],['pyp','PyP']];
const COM002=['pasos','fact','costo','mb1','bonos','mb3','gdir','mc','ind','ron'];
export const X002S={P:{tc:3.4,lab:0.4},M:Object.fromEntries(GS_SEDE.map(([id])=>[id,Array(13).fill(0)])),T:[]};
/**
 * st: hoja del consolidado {P, M (filas de GS), T}; marcas: [{marca, subs:[{sub, cols (14)}]}].
 * Devuelve [12 meses, año, {}] con la suma, los gastos de la sede y el reparto: asig@marca y asig@marca@sub.
 */
export function computeSede002(st,marcas){
  const pc=costoPlan(st.T||[],{tc:st.P.tc}), out=[];
  const factM=(m,i)=>m.subs.reduce((a,s)=>a+(Number(s.cols[i].fact)||0),0);
  for(let i=0;i<12;i++){
    const r={};
    COM002.forEach(k=>r[k]=marcas.reduce((a,m)=>a+m.subs.reduce((b,s)=>b+(Number(s.cols[i][k])||0),0),0));
    SUBS002.forEach(([sb])=>{ ['fact','mc','ron'].forEach(k=>r[k+'@'+sb]=marcas.reduce((a,m)=>a+m.subs.filter(s=>s.sub===sb).reduce((b,s)=>b+(Number(s.cols[i][k])||0),0),0)); });
    r.plan=pc.tot[i];
    GS_SEDE.forEach(([id])=>r[id]=Number(st.M[id]&&st.M[id][i])||0);
    GRUPOS_SEDE.forEach(([g])=>r[g]=0); GS_SEDE.forEach(([id,,g])=>{r[g]+=r[id];});
    r.gpers=r.plan; r.gsede=r.gpers+GRUPOS_SEDE.reduce((a,[g])=>a+r[g],0);
    r.usede=r.ron+r.gsede;
    const ft=marcas.reduce((a,m)=>a+factM(m,i),0), resto=r.gsede-r.plan;
    marcas.forEach(m=>{
      const fm=factM(m,i), sh=ft?fm/ft:(marcas.length?1/marcas.length:0); let pm=0;
      (st.T||[]).forEach((f,j)=>{ const fr=pc.filas[j]; if(!fr) return; pm+=fr.tot[i]*(f.rep&&typeof f.rep==='object'?(Number(f.rep[m.marca])||0)/100:sh); });
      const asig=resto*sh+pm;
      r['part@'+m.marca]=sh; r['asig@'+m.marca]=asig;
      r['um@'+m.marca]=m.subs.reduce((a,s)=>a+(Number(s.cols[i].ron)||0),0)+asig;
      m.subs.forEach(s=>{ const fs=Number(s.cols[i].fact)||0; r['asig@'+m.marca+'@'+s.sub]=asig*(fm?fs/fm:1/m.subs.length); });
    });
    out.push(r);
  }
  const yr={}; for(const k in out[0]) if(!k.startsWith('part@')) yr[k]=out.reduce((a,r)=>a+(Number(r[k])||0),0);
  const fy=marcas.reduce((a,m)=>a+out.reduce((b,_,i)=>b+factM(m,i),0),0);
  marcas.forEach(m=>{ yr['part@'+m.marca]=fy?out.reduce((b,_,i)=>b+factM(m,i),0)/fy:0; });
  return [...out,yr,{}];
}
export function rowsSede002(marcas){
  const sum={src:'FU-002',sum:1,sumTxt:'Σ marcas'};
  const R=[
    ['','Posventa de la sede · suma de las hojas de Repuestos, Taller y PyP de todas las marcas','sec'],
    ['pasos','Pasos vehiculares (Taller)','c',null,null,Object.assign({int:1},sum)],
    ['fact','Facturación','c',null,null,sum],
    ['mb1','MB 1 · Transacción','s'],['mb1','% sobre la facturación','p'],
    ['bonos','Bonos de marca','c',null,null,Object.assign({ind:1},sum)],
    ['mb3','MB 3 · Margen bruto total','s'],['mb3','% sobre la facturación','p'],
    ['gdir','Gastos directos de las marcas','c',null,null,Object.assign({ind:1},sum)],
    ['mc','Margen directo · Σ marcas','s'],['mc','% sobre la facturación','p'],
    ...SUBS002.map(([sb,n])=>['mc@'+sb,'Margen directo · '+n,'c',null,null,{ind:1,l2:1}]),
    ['ind','Gastos indirectos de las hojas de marca (referencia)','c',null,null,Object.assign({ind:1,note:'Lo que hoy está en los indirectos de cada hoja. Los gastos del local (luz, vigilancia, alquiler) irán a la sede integral'},sum)],
    ['ron','MC de las marcas · Σ hojas','s'],
    ['','Gastos de Posventa en la sede · no son de una marca','sec'],
    ['gpers','Personal de Posventa de la sede','g'],
    ['plan','Tabla de personal (jefe de Posventa, personal compartido entre marcas)','c',null,null,{ind:1,src:'Tabla de personal'}]];
  GRUPOS_SEDE.forEach(([g,n])=>{ R.push([g,n,'g']);
    GS_SEDE.filter(x=>x[2]===g).forEach(([id,lab])=>R.push([id,lab,'in',null,null,{ind:1,m:id,note:'Solo cargos directos de Posventa; en blanco si no hay'}])); });
  R.push(['gsede','Gastos de Posventa en la sede','s',null,null,{cls:'gop'}],
    ['usede','Margen de contribución (MC) de Posventa en la sede','s',null,null,{cls:'mc',note:'Después del MC solo van los gastos generales (FU-003)'}],['usede','% sobre la facturación','p'],
    ['','Reparto a las marcas · por su facturación de Posventa (y dentro de la marca, a Repuestos, Taller y PyP por facturación)','sec']);
  marcas.forEach(m=>{ R.push(['part@'+m,'Participación en la facturación · '+m,'p',null,null,{part:1}]);
    R.push(['asig@'+m,'Gastos de Posventa de la sede asignados · '+m,'c',null,null,{ind:1}]);
    R.push(['um@'+m,'MC · '+m,'c',null,null,{ind:1,l2:1}]); });
  return R;
}
