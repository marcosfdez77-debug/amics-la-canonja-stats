-- Permite que la app guarde los datos de la federación que trae el marcador "Importar Amics".
-- Pegar en Supabase > SQL Editor > Run.
drop policy if exists club_oficial_escribir on oficial;
create policy club_oficial_escribir on oficial for insert to authenticated with check (true);
drop policy if exists club_oficial_cambiar on oficial;
create policy club_oficial_cambiar on oficial for update to authenticated using (true) with check (true);
grant insert, update on oficial to authenticated;
-- la lectura automática desde Supabase no funciona (la federación la bloquea): se quita
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname in ('federacion-diaria', 'federacion-finde');
exception when others then null;
end $$;
select 'Listo' as resultado;
