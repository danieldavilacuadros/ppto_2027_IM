-- 010 · Lectura de las hojas que llegan enlazadas a otro formato.
-- Un jefe comercial ve su FU-001, pero el marketing de su marca vive en FU-001-B (de Marketing): sin permiso de
-- lectura, su hoja mostraba los valores de ejemplo en lugar del marketing real. Esta política deja LEER (no editar)
-- la hoja de marketing a quien ve la hoja donde ese marketing se enlaza.
create policy hojas_leer_enlaces on public.hojas for select to authenticated using (
  formato = 'FU-001-B' and (
    -- marketing de la marca → FU-001 de la marca y consolidado de Unidades de la sede
    (hoja = 'marca' and (public.puede_ver('unidades', sede, alcance) or public.puede_ver('unidades', sede, '*')))
    -- marketing de financiamiento y de accesorios → IF&E de la marca y de la sede, y consolidado de Unidades
    or (hoja in ('fin', 'acc') and (public.puede_ver('ife', sede, alcance) or public.puede_ver('ife', sede, '*') or public.puede_ver('unidades', sede, '*')))
    -- marketing de Seminuevos → FU-004-S de la sede
    or (hoja = 'semi' and public.puede_ver('seminuevos', sede, '*'))
    -- marketing de Posventa de la marca → Repuestos, Taller y PyP de la marca
    or (hoja = 'posv' and public.puede_ver('posventa', sede, alcance))
  )
);
