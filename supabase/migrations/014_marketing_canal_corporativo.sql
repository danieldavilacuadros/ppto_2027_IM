-- 014 · Marketing (FU-001-B) · hoja «Canal Corporativo»: una sola hoja (sede '*', alcance 'corp'), sin marcas.
-- Quien edita el Marketing total recibe acceso de edición a esa hoja.
-- (Una primera versión daba acceso por marca con sede 'CORPORATIVO'; esos accesos se quitan.)
delete from public.accesos where linea = 'marketing' and sede = 'CORPORATIVO';

insert into public.accesos (perfil_id, linea, sede, alcance, puede_editar)
select a.perfil_id, 'marketing', '*', 'corp', true
from public.accesos a
where a.linea = 'marketing' and a.sede = '*' and a.alcance = 'total' and a.puede_editar
on conflict (perfil_id, linea, sede, alcance) do nothing;
