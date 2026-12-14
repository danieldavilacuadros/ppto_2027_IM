-- 015 · Consolidado de Posventa por sede (FU-002, hoja «sede», alcance '*'): nivel 2a de la cascada.
-- 1) La línea Posventa tiene consolidado de sede: en Configuración › Permisos aparece la columna «Consolidado de sede».
update public.lineas set con_consolidado = true where id = 'posventa';
-- 2) Quien ve el consolidado de Posventa de una sede puede LEER (no editar) las hojas de Repuestos, Taller y PyP de todas
--    las marcas de esa sede y el marketing de Posventa (FU-001-B «posv») que se les suma.
create policy hojas_leer_consolidado_posventa on public.hojas for select to authenticated using (
  ((formato = 'FU-002' and hoja in ('rep', 'taller', 'pyp')) or (formato = 'FU-001-B' and hoja = 'posv'))
  and public.puede_ver('posventa', sede, '*')
);
