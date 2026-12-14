-- 018 · Canal Corporativo de vehículos (FU-005-C): una sola hoja nacional (sede '*', alcance 'total') en la línea
-- «corporativo», que ya existía sin hojas. En Configuración › Permisos aparece la casilla «Canal Corporativo».
update public.lineas set extras = '[["total","Canal Corporativo"]]'::jsonb where id = 'corporativo';
select id, nombre, formato, tipo, extras from public.lineas where id = 'corporativo';
