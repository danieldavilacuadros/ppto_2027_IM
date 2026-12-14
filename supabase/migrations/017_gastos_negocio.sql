-- 017 · Gastos del negocio (FU-008-N, nivel 3 de la cascada): una hoja nacional por negocio, formato libre como las
-- áreas de FU-003 (tabla de personal + agrupaciones). Línea «negocio» de tipo global: una casilla por hoja en Permisos.
-- IF&E no tiene hoja aquí: sus gastos nacionales van en FU-001-A «Gastos de línea».
insert into public.lineas (id, nombre, formato, tipo, con_consolidado, extras, orden)
values ('negocio', 'Gastos del negocio', 'FU-008-N', 'global', false,
  '[["n-unidades","Unidades"],["n-posv","Posventa"],["n-semi","Seminuevos"],["n-lub","Lubricantes"],["n-corp","Canal Corporativo"]]', 10)
on conflict (id) do nothing;
select id, nombre, formato, tipo, extras, orden from public.lineas order by orden;
