// Motor de FU-006-L (Lubricantes): una sola hoja nacional, un solo negocio (sin sedes ni B2C/B2B).
// Estructura v2 (15/12/2026), del Excel «Esquema_presupuesto_Lubricantes_2027_mensual_2»: Volumen → Facturación →
// MB 1 (con el flete de compra T1) → MB 2 → MB 3 → todos los gastos del negocio = Margen de contribución (MC).
// Los gastos generales (FU-003) los reparte el Resumen por facturación; aquí no se cargan.
// Gastos homologados con Unidades, Posventa y Seminuevos (15/12/2026): las remuneraciones directas, de sede y de negocio
// se juntan en «Cargas del personal»; servicios varios, mantenimiento y limpieza van a «Gestión de tienda»; la carta
// fianza a «Gastos financieros»; la representación de gerencia e IC a «Gastos de representación».
// Convención del Excel: ingresos en positivo y costos y gastos en negativo. Montos en US$.
// La columna histórica sale de la posición 12 de cada insumo (por ahora vacía).
/* eslint-disable */

/** Valores del Excel (posición 12 = histórico, vacío) */
export const XLUB={
  P:{},
  M:{
    vol:[3528.89,3309.23,3757.15,3809.64,3746.73,4015.38,3725.9,4038.19,4210.03,4525.77,4210.03,3683.77,0],
    fact:[2844640,2667570,3028650,3070950,3020250,3236800,3003460,3255190,3393700,3648230,3393700,2969490,0],
    flc:[-97394.6,-101160,-122817,-115556,-111630,-115556,-111630,-115556,-115556,-129827,-115556,-104790,0],
    costo:[-2456100,-2303210,-2614970,-2651500,-2607720,-2794690,-2593220,-2810570,-2930160,-3149930,-2930160,-2563890,0],
    desc:[219004,206680,241514,245390,232030,264057,231231,266090,269515,300972,289960,253715,0],
    bdf:[0,0,85000,0,0,95000,0,0,95000,0,0,85000,0],
    t2:[-24511.6,-23088,-30257,-27529.2,-27741.5,-27593.8,-27527.7,-28269.4,-27266.4,-27343.5,-28294.1,-27686.4,0],
    t3:[-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,0],
    sueldos:[-52426.1,-52230.8,-52230.8,-54704.7,-54704.7,-54704.7,-54704.7,-54704.7,-54704.7,-54704.7,-54704.7,-54704.7,0],
    comis:[-37670.4,-35629.44,-39791.33,-40279.02,-39694.54,-43329.64,-40639.99,-43541.56,-45138.13,-48072.01,-45138.13,-40248.47,0],
    lab:[-36668.85,-36571.19,-36571.17,-37805.7,-37805.63,-41889.85,-41889.74,-41889.85,-41889.93,-41889.93,-41889.93,-41889.72,0],
    terc:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    eqs:[-4510,-4510,-4510,-4785,-4785,-4785,-4785,-4785,-4785,-4785,-4785,-4785,0],
    promo:[-48700,-60200,-37000,-62000,-31500,-54600,-59900,-65100,-126500,-116900,-70800,-59000,0],
    canal:[-12323.5,-16409.4,-41309.4,-9609.44,-17409.4,-40309.4,-12102.9,-16502.9,-36302.9,-6302.91,-12402.9,-36302.9,0],
    brand:[-5415.27,-22517.9,-1499.99,-5800,-5500,-1499.99,-12517.9,-7499.96,-1499.99,-1499.99,-7499.96,-1499.99,0],
    b2b:[-1800,-4200,-2300,-2600.01,-4200,-2300,-1000,-2700,-2300,-1500,-2700,-1000,0],
    rmant:[-301.64,-933.28,-391.13,-736.48,-338.82,-150.86,-1565.91,-303.79,-504.35,-776.88,-86.54,-933.28,0],
    limp:[0,-187.06,-620.76,0,0,0,0,-206.84,0,-428.33,-267.8,-187.06,0],
    serv:[-6681.06,-13563.7,-10601.8,-14641.1,-11883.2,-7940.77,-18652.5,-8252.69,-8729.14,-10666.6,-11703.5,-13563.7,0],
    tel:[-362.97,-735.09,-372.34,0,-781.3,-1556.69,-734.02,-738.08,-820.18,-875.82,-515.63,-735.09,0],
    segv:[-918.37,-929.93,-942.06,-929.72,-939.94,-954.11,-968.43,-970.59,-982.02,-1006.72,-1321.47,-929.93,0],
    util:[-196.16,-18.03,-49.63,-118.92,-179.04,-52.17,-333.74,-316.77,-61.3,-246.37,-48.47,-18.03,0],
    sumi:[-798.79,-617.56,-547.51,-572.66,-707.47,-253.01,-2214.64,-241.25,-675.51,-387.9,-302.47,-617.56,0],
    gaso:[-2868.91,-4284.76,-4614.99,-4751.5,-4579.43,-4289.33,-6152.71,-5002.92,-6922.81,-5490.78,-3860.58,-4284.76,0],
    fianza:[-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,0],
    pas:[-2990.87,-2968.01,-2865.15,-2968.01,-2968.01,-2894.87,-2997.72,-2997.72,-2894.87,-2997.72,-2997.72,-2894.87,0],
    hosp:[-3302.86,-3177.15,-2971.43,-3245.72,-3177.15,-3017.15,-3291.43,-3222.86,-3017.15,-3291.43,-3222.86,-3017.15,0],
    movi:[-1990.86,-1933.7,-1887.99,-1945.13,-1933.7,-1906.27,-1963.42,-1951.99,-1906.27,-1963.42,-1951.99,-1906.27,0],
    alim:[-3161.15,-2989.72,-2852.57,-3024,-2989.72,-2907.43,-3078.86,-3044.57,-2907.43,-3078.86,-3044.57,-2907.43,0],
    otros:[-2799.71,-2541.14,-2496.85,-2598.29,-2794.01,-2295.43,-2799.71,-2541.14,-2496.85,-2598.29,-2794.01,-2295.43,0],
    alq:[-18240.78,-8996.39,-10320.42,-6244.75,-8687.03,-11917.79,-12186.1,-10965.11,-13553.95,-10992.85,-7588.58,-8996.39,0],
    elec:[-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,0],
    agua:[-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,0],
    tic:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    depr:[-13051.5,-12201.6,-13848.3,-14083.5,-13818.9,-14895.4,-13741.5,-14985.2,-15609.7,-16805.2,-15699.7,-13721,0]

  }
};

// [id, rubro, grupo o subtotal al que suma, fila del Excel]
const IN=[
  ['vol','Volumen · barriles','barr',7],
  ['fact','Facturación bruta','fact',9],
  ['flc','(−) T1 · flete de compra','mb1',11],
  ['costo','(−) Costo','mb1',12],
  ['desc','(+) Descuentos tácticos Terpel','mb2',18],
  ['bdf','(+) BDF · fondo de desarrollo de marca','mb2',19],
  ['t2','(−) Fletes y gastos de distribución · T2','mb3',25],
  ['t3','(−) Transporte de carga interplaza · T3','mb3',26],
  ['sueldos','Sueldos básicos','pers',null,'Remuneraciones fijas: vendedores y B2B/B2C, personal de sede (ADV, almaceneros, jefes o coordinadores) y de negocio (jefes multisede, analistas, marketing, gerente)'],
  ['comis','Comisiones y remuneración variable','pers',null,'Remuneraciones variables de todo el personal del negocio'],
  ['lab','Costo laboral','pers',null,'40 % sobre las remuneraciones'],
  ['terc','Terceros · recibos por honorarios','pers',null],
  ['eqs','Laptops, equipos, licencias y celular','pers',null,'US$ 55 por trabajador al mes'],
  ['promo','Promociones tácticas','mkt',40],
  ['canal','Plan al canal','mkt',41],
  ['brand','Branding y otros','mkt',42],
  ['b2b','Plan B2B','mkt',43],
  ['rmant','Reparación y mantenimiento de local','tienda',74],
  ['limp','Personal de limpieza general','tienda',75],
  ['serv','Servicios varios','tienda',60],
  ['tel','Servicio telefónico','tienda',61],
  ['segv','Seguros varios','tienda',62],
  ['util','Útiles de escritorio','tienda',63],
  ['sumi','Suministros diversos','tienda',64],
  ['gaso','Gasolina · lubricantes','tienda',65],
  ['fianza','Carta de fianza','fin',94],
  ['pas','Pasajes','repr',46],
  ['hosp','Hospedaje','repr',47],
  ['movi','Movilidad','repr',48],
  ['alim','Alimentación','repr',49],
  ['otros','Representación de gerencia e IC (repartida por volumen)','repr',84],
  ['alq','Alquiler de local, transporte y equipos','alqG',null,'Edificaciones, equipo de transporte y equipos diversos'],
  ['elec','Electricidad','sbas',80],
  ['agua','Agua','sbas',81],
  ['tic','Teléfono, internet y cable','sbas',null],
  ['depr','Depreciación','depG',73]];
/** grupos de gastos, con los nombres de Unidades, Posventa y Seminuevos: [id, nombre] */
const GASTOS=[['pers','Cargas del personal'],['mkt','Marketing'],['tienda','Gestión de tienda'],['fin','Gastos financieros'],
  ['repr','Gastos de representación'],['alqG','Alquileres'],['sbas','Servicios básicos'],['depG','Depreciación']];
/** claves de la versión anterior (remuneraciones por bloque, alquiler y servicios separados) → clave homologada */
const ANTES={sueldos:['rdF','rsF','rnF'],comis:['rdV','rsV','rnV'],lab:['rdL','rsL','rnL'],terc:['rdH','rsH','rnH'],eqs:['rdE','rsE','rnE'],alq:['edif','eqt','eqd'],tic:['inet','cable']};
/** Una hoja guardada con las claves anteriores se lee sumando sus filas en la clave homologada. */
export function homologarL(M){
  const r={...M};
  for(const k in ANTES){
    if(r[k]!=null || !ANTES[k].some(o=>r[o]!=null)) continue;
    r[k]=Array.from({length:13},(_,i)=>ANTES[k].reduce((a,o)=>a+(Number(r[o]&&r[o][i])||0),0));
  }
  Object.values(ANTES).flat().forEach(o=>delete r[o]);
  return r;
}

function linea(m){
  const r={}; IN.forEach(([k])=>r[k]=Number(m[k])||0);
  const g=(dest)=>IN.filter(x=>x[2]===dest).reduce((a,[k])=>a+r[k],0);
  r.barr=g('barr'); r.mb1=g('fact')+g('mb1'); r.mb2=r.mb1+g('mb2'); r.mb3=r.mb2+g('mb3');
  GASTOS.forEach(([k])=>r[k]=g(k));
  r.gop=GASTOS.reduce((a,[k])=>a+r[k],0); r.mc=r.mb3+r.gop;
  return r;
}
/** [12 meses, año, histórico] */
export function computeL(st){
  const M=homologarL(st.M);
  const col=i=>{const m={}; for(const k in M) m[k]=M[k]&&M[k][i]; return linea(m);};
  const months=Array.from({length:12},(_,i)=>col(i));
  const yr={}; for(const k in months[0]) yr[k]=months.reduce((a,r)=>a+(Number(r[k])||0),0);
  const hayH=Object.values(M).some(a=>a&&Number(a[12]));
  return [...months,yr,hayH?col(12):{}];
}
export function rowsL(){
  const inp=(dest)=>IN.filter(x=>x[2]===dest).map(([k,lab,,x,note])=>[k,lab,'in',x,null,Object.assign({ind:1,m:k},note?{note}:{})]);
  return [
    ['','Volumen y facturación','sec'],
    ...inp('barr').map(f=>{f[5]={m:'vol',note:'Barriles'}; return f;}),
    ...inp('fact').map(f=>{f[5]={m:'fact'}; return f;}),
    ['','Margen bruto','sec'],
    ...inp('mb1'),
    ['mb1','MB 1 · Transacción','s',14],['mb1','% sobre la facturación bruta','p'],
    ...inp('mb2'),
    ['mb2','MB 2','s',21],['mb2','% sobre la facturación bruta','p'],
    ...inp('mb3'),
    ['mb3','MB 3 · Margen bruto final','s',28],['mb3','% sobre la facturación bruta','p'],
    ['','Gastos del negocio · todos van al margen de contribución','sec'],
    ...GASTOS.flatMap(([id,lab])=>[[id,lab,'g'],...inp(id)]),
    ['gop','Total gastos del negocio','s',null,null,{cls:'gop'}],
    ['mc','Margen de contribución (MC)','s',97,null,{cls:'mc',note:'Después del MC solo van los gastos generales (FU-003), que reparte el Resumen por facturación'}],['mc','% sobre la facturación bruta','p']];
}
