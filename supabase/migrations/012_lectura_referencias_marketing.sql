-- 012 · Marketing (FU-001-B) muestra como referencia los ingresos y el volumen de otros negocios:
-- financiamiento y accesorios (FU-001-A + unidades de FU-001), Posventa (FU-002) y Seminuevos (FU-004-S).
-- Quien ve la hoja de marketing de una sede y marca puede LEER (no editar) esas hojas de la misma sede y marca.
create policy hojas_leer_ref_marketing on public.hojas for select to authenticated using (
  (formato in ('FU-001', 'FU-001-A') and hoja = 'marca' and public.puede_ver('marketing', sede, alcance))
  or (formato = 'FU-002' and hoja in ('rep', 'taller', 'pyp') and public.puede_ver('marketing', sede, alcance))
  or (formato = 'FU-004-S' and hoja = 'sede' and public.puede_ver('marketing', sede, '*'))
);
