-- 014 · Marketing (FU-001-B) · hoja «Canal Corporativo»: por marca, con sede = 'CORPORATIVO' (el canal se trata como una sede más).
-- Quien edita el Marketing total recibe acceso de edición al Canal Corporativo de todas las marcas.
insert into public.accesos (perfil_id, linea, sede, alcance, puede_editar)
select a.perfil_id, 'marketing', 'CORPORATIVO', m.nombre, true
from public.accesos a cross join public.marcas m
where a.linea = 'marketing' and a.sede = '*' and a.alcance = 'total' and a.puede_editar
on conflict (perfil_id, linea, sede, alcance) do nothing;

select p.nombre, count(*) as marcas_corporativo
from public.accesos a join public.perfiles p on p.id = a.perfil_id
where a.linea = 'marketing' and a.sede = 'CORPORATIVO' group by p.nombre;
