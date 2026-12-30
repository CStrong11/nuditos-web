-- =====================================================================
-- NUDITOS · Ganancia para el precio sugerido
-- Ejecutar UNA VEZ en el SQL Editor de Supabase.
--
-- Precio sugerido = lo que cuesta hacerlo (materiales + tiempo) + ganancia %.
--   · proyectos.ganancia: % propio de ese proyecto (null = usa el general).
--   · perfiles.ganancia:  % general de la persona (null = 30, el de la app).
-- Solo agrega dos columnas vacías: no cambia ningún dato.
-- =====================================================================

alter table public.perfiles
  add column if not exists ganancia numeric check (ganancia between 0 and 1000);

alter table public.proyectos
  add column if not exists ganancia numeric check (ganancia between 0 and 1000);

-- Para que la app vea las columnas de inmediato.
notify pgrst, 'reload schema';
