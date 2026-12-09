-- 009 · Restablecer la contraseña de un usuario desde Configuración › Usuarios (solo administración).
-- Administración escribe una contraseña temporal; el usuario entra con ella y el sistema le obliga a cambiarla
-- (se apaga la marca clave_propia de su cuenta, igual que en el primer ingreso). No se envía ningún correo.
create or replace function public.restablecer_clave(p_perfil uuid, p_clave text)
returns void language plpgsql security definer set search_path = public, extensions, auth as $$
declare v_rol text;
begin
  if not public.es_admin() then raise exception 'Solo administración puede restablecer contraseñas'; end if;
  if p_perfil = auth.uid() then raise exception 'Tu propia contraseña se cambia en «Mi cuenta»'; end if;
  if length(coalesce(p_clave, '')) < 8 then raise exception 'La contraseña temporal debe tener al menos 8 caracteres'; end if;
  select rol into v_rol from public.perfiles where id = p_perfil;
  -- la subadministración no toca administradores
  if v_rol = 'administrador' and not public.es_rol(array['administrador']) then raise exception 'No puedes restablecer la contraseña de un administrador'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"clave_propia": false}'::jsonb,
         updated_at = now()
   where id = p_perfil;
  if not found then raise exception 'Este usuario todavía no tiene cuenta: créala primero en Supabase › Authentication'; end if;
end $$;
revoke all on function public.restablecer_clave(uuid, text) from public, anon;
grant execute on function public.restablecer_clave(uuid, text) to authenticated;
