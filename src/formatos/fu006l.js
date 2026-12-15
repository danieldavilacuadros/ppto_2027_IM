// Motor de FU-006-L (Lubricantes): una sola hoja nacional, un solo negocio (sin sedes ni B2C/B2B).
// Estructura v2 (15/12/2026), del Excel «Esquema_presupuesto_Lubricantes_2027_mensual_2»: Volumen → Facturación →
// MB 1 (con el flete de compra T1) → MB 2 → MB 3 → todos los gastos del negocio = Margen de contribución (MC).
// Los gastos generales (FU-003) los reparte el Resumen por facturación; aquí no se cargan.
// Convención del Excel: ingresos en positivo y costos y gastos en negativo. Montos en US$.
// La columna histórica sale de la posición 12 de cada insumo (por ahora vacía).
/* eslint-disable */

/** Valores del Excel (posición 12 = histórico, vacío) */
export const XLUB={
  P:{},
  M:{
    vol:[3528.89,3309.23,3757.15,3809.64,3746.73,4015.38,3725.9,4038.19,4210.03,4525.77,4210.03,3683.77,0],
    fact:[2.84464e+06,2.66757e+06,3.02865e+06,3.07095e+06,3.02025e+06,3.2368e+06,3.00346e+06,3.25519e+06,3.3937e+06,3.64823e+06,3.3937e+06,2.96949e+06,0],
    flc:[-97394.6,-101160,-122817,-115556,-111630,-115556,-111630,-115556,-115556,-129827,-115556,-104790,0],
    costo:[-2.4561e+06,-2.30321e+06,-2.61497e+06,-2.6515e+06,-2.60772e+06,-2.79469e+06,-2.59322e+06,-2.81057e+06,-2.93016e+06,-3.14993e+06,-2.93016e+06,-2.56389e+06,0],
    desc:[219004,206680,241514,245390,232030,264057,231231,266090,269515,300972,289960,253715,0],
    bdf:[0,0,85000,0,0,95000,0,0,95000,0,0,85000,0],
    t2:[-24511.6,-23088,-30257,-27529.2,-27741.5,-27593.8,-27527.7,-28269.4,-27266.4,-27343.5,-28294.1,-27686.4,0],
    t3:[-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,-10108,0],
    rdF:[-18371.7,-18376.7,-18376.7,-18733.7,-18733.7,-18733.7,-18733.7,-18733.7,-18733.7,-18733.7,-18733.7,-18733.7,0],
    rdV:[-29847.3,-28230.2,-31527.8,-31914.2,-31451.1,-34331.3,-32200.2,-34499.2,-35764.2,-38088.8,-35764.2,-31890,0],
    rdL:[-19624.7,-19399.6,-19832.7,-20160,-20099.3,-22675.6,-22378.9,-22698.3,-22866.1,-23160.8,-22866.1,-22334.3,0],
    rdH:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    rdE:[-2035,-2035,-2035,-2090,-2090,-2090,-2090,-2090,-2090,-2090,-2090,-2090,0],
    promo:[-48700,-60200,-37000,-62000,-31500,-54600,-59900,-65100,-126500,-116900,-70800,-59000,0],
    canal:[-12323.5,-16409.4,-41309.4,-9609.44,-17409.4,-40309.4,-12102.9,-16502.9,-36302.9,-6302.91,-12402.9,-36302.9,0],
    brand:[-5415.27,-22517.9,-1499.99,-5800,-5500,-1499.99,-12517.9,-7499.96,-1499.99,-1499.99,-7499.96,-1499.99,0],
    b2b:[-1800,-4200,-2300,-2600.01,-4200,-2300,-1000,-2700,-2300,-1500,-2700,-1000,0],
    pas:[-2990.87,-2968.01,-2865.15,-2968.01,-2968.01,-2894.87,-2997.72,-2997.72,-2894.87,-2997.72,-2997.72,-2894.87,0],
    hosp:[-3302.86,-3177.15,-2971.43,-3245.72,-3177.15,-3017.15,-3291.43,-3222.86,-3017.15,-3291.43,-3222.86,-3017.15,0],
    movi:[-1990.86,-1933.7,-1887.99,-1945.13,-1933.7,-1906.27,-1963.42,-1951.99,-1906.27,-1963.42,-1951.99,-1906.27,0],
    alim:[-3161.15,-2989.72,-2852.57,-3024,-2989.72,-2907.43,-3078.86,-3044.57,-2907.43,-3078.86,-3044.57,-2907.43,0],
    rsF:[-19734.4,-19530.2,-19530.2,-21694.6,-21694.6,-21694.6,-21694.6,-21694.6,-21694.6,-21694.6,-21694.6,-21694.6,0],
    rsV:[-597.96,-565.56,-631.59,-639.36,-630.07,-687.76,-645.08,-691.13,-716.48,-763.05,-716.48,-638.86,0],
    rsL:[-8274.16,-8363.67,-8011.63,-8886.67,-8937.97,-9560.95,-9811.91,-9541.74,-9399.82,-9150.46,-9399.82,-9849.63,0],
    rsH:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    rsE:[-1925,-1925,-1925,-2145,-2145,-2145,-2145,-2145,-2145,-2145,-2145,-2145,0],
    serv:[-6681.06,-13563.7,-10601.8,-14641.1,-11883.2,-7940.77,-18652.5,-8252.69,-8729.14,-10666.6,-11703.5,-13563.7,0],
    tel:[-362.97,-735.09,-372.34,0,-781.3,-1556.69,-734.02,-738.08,-820.18,-875.82,-515.63,-735.09,0],
    segv:[-918.37,-929.93,-942.06,-929.72,-939.94,-954.11,-968.43,-970.59,-982.02,-1006.72,-1321.47,-929.93,0],
    util:[-196.16,-18.03,-49.63,-118.92,-179.04,-52.17,-333.74,-316.77,-61.3,-246.37,-48.47,-18.03,0],
    sumi:[-798.79,-617.56,-547.51,-572.66,-707.47,-253.01,-2214.64,-241.25,-675.51,-387.9,-302.47,-617.56,0],
    gaso:[-2868.91,-4284.76,-4614.99,-4751.5,-4579.43,-4289.33,-6152.71,-5002.92,-6922.81,-5490.78,-3860.58,-4284.76,0],
    edif:[-16778.5,-8275.19,-9493.08,-5744.13,-7990.64,-10962.4,-11209.2,-10086.1,-12467.4,-10111.6,-6980.24,-8275.19,0],
    eqt:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    eqd:[-1462.28,-721.2,-827.34,-500.62,-696.39,-955.39,-976.9,-879.01,-1086.55,-881.25,-608.34,-721.2,0],
    depr:[-13051.5,-12201.6,-13848.3,-14083.5,-13818.9,-14895.4,-13741.5,-14985.2,-15609.7,-16805.2,-15699.7,-13721,0],
    rmant:[-301.64,-933.28,-391.13,-736.48,-338.82,-150.86,-1565.91,-303.79,-504.35,-776.88,-86.54,-933.28,0],
    limp:[0,-187.06,-620.76,0,0,0,0,-206.84,0,-428.33,-267.8,-187.06,0],
    inet:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    elec:[-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,-664.28,0],
    agua:[-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,-172.86,0],
    cable:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    otros:[-2799.71,-2541.14,-2496.85,-2598.29,-2794.01,-2295.43,-2799.71,-2541.14,-2496.85,-2598.29,-2794.01,-2295.43,0],
    rnF:[-14320,-14323.9,-14323.9,-14276.4,-14276.4,-14276.4,-14276.4,-14276.4,-14276.4,-14276.4,-14276.4,-14276.4,0],
    rnV:[-7225.14,-6833.68,-7631.94,-7725.46,-7613.37,-8310.58,-7794.71,-8351.23,-8657.45,-9220.16,-8657.45,-7719.61,0],
    rnL:[-8769.99,-8807.92,-8726.84,-8759.03,-8768.36,-9653.3,-9698.93,-9649.81,-9624.01,-9578.67,-9624.01,-9705.79,0],
    rnH:[0,0,0,0,0,0,0,0,0,0,0,0,0],
    rnE:[-550,-550,-550,-550,-550,-550,-550,-550,-550,-550,-550,-550,0],
    fianza:[-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,-5833.33,0]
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
  ['rdF','Fijas','remD',32],
  ['rdV','Variables','remD',33],
  ['rdL','Costo laboral (40 %)','remD',34],
  ['rdH','Terceros · recibo por honorarios','remD',35],
  ['rdE','Costo por trabajador (US$ 55 al mes)','remD',36],
  ['promo','Promociones tácticas','mkt',40],
  ['canal','Plan al canal','mkt',41],
  ['brand','Branding y otros','mkt',42],
  ['b2b','Plan B2B','mkt',43],
  ['pas','Pasajes','repr',46],
  ['hosp','Hospedaje','repr',47],
  ['movi','Movilidad','repr',48],
  ['alim','Alimentación','repr',49],
  ['rsF','Fijas','remS',53],
  ['rsV','Variables','remS',54],
  ['rsL','Costo laboral (40 %)','remS',55],
  ['rsH','Terceros · recibo por honorarios','remS',56],
  ['rsE','Costo por trabajador (US$ 55 al mes)','remS',57],
  ['serv','Servicios varios','servG',60],
  ['tel','Servicio telefónico','servG',61],
  ['segv','Seguros varios','servG',62],
  ['util','Útiles de escritorio','servG',63],
  ['sumi','Suministros diversos','servG',64],
  ['gaso','Gasolina lubricantes','servG',65],
  ['edif','Edificaciones','alq',68],
  ['eqt','Equipo de transporte','alq',69],
  ['eqd','Equipos diversos','alq',70],
  ['depr','Depreciación','depm',73],
  ['rmant','Reparación y mantenimiento','depm',74],
  ['limp','Servicio de personal de limpieza','depm',75],
  ['inet','Internet','sbas',79],
  ['elec','Electricidad','sbas',80],
  ['agua','Agua','sbas',81],
  ['cable','Cable','sbas',82],
  ['otros','Representación no asignada a sede o canal (gerencia, IC), repartida por volumen','otros',84],
  ['rnF','Fijas','remN',87],
  ['rnV','Variables','remN',88],
  ['rnL','Costo laboral (40 %)','remN',89],
  ['rnH','Terceros · recibo por honorarios','remN',90],
  ['rnE','Costo por trabajador (US$ 55 al mes)','remN',91],
  ['fianza','Carta de fianza','fin',94]];
/** grupos de gastos, en el orden del Excel: [id, nombre, fila] */
const GASTOS=[['remD','Remuneraciones directas · vendedores y personal de B2B o B2C',31],['mkt','Marketing',39],['repr','Representación',45],
  ['remS','Remuneraciones de sede · ADV, almaceneros, jefes o coordinadores de sede',52],['servG','Servicios varios',59],['alq','Alquiler',67],
  ['depm','Depreciación y mantenimiento',72],['sbas','Servicios básicos',78],['otros','Otros gastos atribuibles a Lubricantes',84],
  ['remN','Remuneraciones de negocio · jefes multisede, analistas, marketing, gerente',86],['fin','Financieros e intereses',93]];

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
  const col=i=>{const m={}; for(const k in st.M) m[k]=st.M[k]&&st.M[k][i]; return linea(m);};
  const months=Array.from({length:12},(_,i)=>col(i));
  const yr={}; for(const k in months[0]) yr[k]=months.reduce((a,r)=>a+(Number(r[k])||0),0);
  const hayH=Object.values(st.M).some(a=>a&&Number(a[12]));
  return [...months,yr,hayH?col(12):{}];
}
export function rowsL(){
  const inp=(dest)=>IN.filter(x=>x[2]===dest).map(([k,lab,,x])=>[k,lab,'in',x,null,{ind:1,m:k}]);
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
    ...GASTOS.flatMap(([id,lab,x])=>[[id,lab,'g',x],...inp(id)]),
    ['gop','Total gastos del negocio','s',null,null,{cls:'gop'}],
    ['mc','Margen de contribución (MC)','s',97,null,{cls:'mc',note:'Después del MC solo van los gastos generales (FU-003), que reparte el Resumen por facturación'}],['mc','% sobre la facturación bruta','p']];
}
