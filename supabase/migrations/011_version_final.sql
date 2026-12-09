-- 011 · «Versión final» por hoja: el responsable la finaliza y queda bloqueada hasta que administración la reabra.
-- Cada finalización y reapertura queda en hojas_log (quién y cuándo).
alter table public.hojas add column if not exists finalizado boolean not null default false;
alter table public.hojas add column if not exists finalizado_por uuid;
alter table public.hojas add column if not exists finalizado_en timestamptz;

create table if not exists public.hojas_log (
  id         bigint generated always as identity primary key,
  formato    text not null,
  hoja       text not null,
  sede       text not null,
  alcance    text not null,
  anio       int  not null,
  accion     text not null check (accion in ('finalizar','reabrir')),
  perfil_id  uuid default auth.uid(),
  en         timestamptz not null default now()
);
alter table public.hojas_log enable row level security;
-- lo ven administración y gerencia; nadie lo escribe a mano (lo llena el trigger)
create policy hojas_log_leer on public.hojas_log for select to authenticated
  using (public.es_rol(array['administrador','subadministrador','gerente']));
grant select on public.hojas_log to authenticated;

create or replace function public.hojas_version_final()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    -- una hoja en versión final no se modifica, salvo por administración
    if old.finalizado and not public.es_admin() then
      raise exception 'Esta hoja está en versión final. Para modificarla, pide a administración que la reabra.';
    end if;
    if new.finalizado and not old.finalizado then
      new.finalizado_por := auth.uid(); new.finalizado_en := now();
      insert into public.hojas_log (formato, hoja, sede, alcance, anio, accion) values (new.formato, new.hoja, new.sede, new.alcance, new.anio, 'finalizar');
    elsif old.finalizado and not new.finalizado then
      new.finalizado_por := null; new.finalizado_en := null;
      insert into public.hojas_log (formato, hoja, sede, alcance, anio, accion) values (new.formato, new.hoja, new.sede, new.alcance, new.anio, 'reabrir');
    end if;
  elsif tg_op = 'INSERT' and new.finalizado then
    new.finalizado_por := auth.uid(); new.finalizado_en := now();
    insert into public.hojas_log (formato, hoja, sede, alcance, anio, accion) values (new.formato, new.hoja, new.sede, new.alcance, new.anio, 'finalizar');
  end if;
  return new;
end $$;

drop trigger if exists hojas_version_final on public.hojas;
create trigger hojas_version_final before insert or update on public.hojas
  for each row execute function public.hojas_version_final();
