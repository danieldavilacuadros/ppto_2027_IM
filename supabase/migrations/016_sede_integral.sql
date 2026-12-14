-- 016 · Sede integral (FU-007-S, nivel 2b de la cascada): una hoja por sede con los costos comunes del local
-- y el personal compartido. Línea propia «sedeint» de tipo «sede» (una casilla por sede en Configuración › Permisos).
-- Los responsables de cada sede se asignan en Configuración › Permisos (no van en este archivo: el repositorio es público).
insert into public.lineas (id, nombre, formato, tipo, con_consolidado, extras, orden)
values ('sedeint', 'Sede integral', 'FU-007-S', 'sede', false, '[]', 9)
on conflict (id) do nothing;
select id, nombre, formato, tipo, orden from public.lineas order by orden;
