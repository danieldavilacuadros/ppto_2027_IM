-- 013 · El log de versión final se registraba dos veces al guardar con upsert (trigger de INSERT y luego de UPDATE).
-- El trigger BEFORE sigue bloqueando y fijando quién/cuándo; el registro pasa a triggers AFTER, que solo corren
-- sobre la fila que de verdad se insertó o actualizó.
create or replace function public.hojas_version_final()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if old.finalizado and not public.es_admin() then
      raise exception 'Esta hoja está en versión final. Para modificarla, pide a administración que la reabra.';
    end if;
    if new.finalizado and not old.finalizado then new.finalizado_por := auth.uid(); new.finalizado_en := now();
    elsif old.finalizado and not new.finalizado then new.finalizado_por := null; new.finalizado_en := null;
    end if;
  elsif tg_op = 'INSERT' and new.finalizado then
    new.finalizado_por := auth.uid(); new.finalizado_en := now();
  end if;
  return new;
end $$;

create or replace function public.hojas_version_final_log()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT' and new.finalizado) or (tg_op = 'UPDATE' and new.finalizado and not old.finalizado) then
    insert into public.hojas_log (formato, hoja, sede, alcance, anio, accion) values (new.formato, new.hoja, new.sede, new.alcance, new.anio, 'finalizar');
  elsif tg_op = 'UPDATE' and old.finalizado and not new.finalizado then
    insert into public.hojas_log (formato, hoja, sede, alcance, anio, accion) values (new.formato, new.hoja, new.sede, new.alcance, new.anio, 'reabrir');
  end if;
  return null;
end $$;

drop trigger if exists hojas_version_final_log on public.hojas;
create trigger hojas_version_final_log after insert or update on public.hojas
  for each row execute function public.hojas_version_final_log();
