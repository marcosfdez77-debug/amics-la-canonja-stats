-- Amics La Canonja: leer cada día calendario, resultados, clasificación y plantillas
-- de la web oficial de la federación (resultadosbalonmano.isquad.es).
-- Pegar entero en Supabase > SQL Editor > Run. Se puede volver a ejecutar sin problema.

create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

-- datos oficiales tal como los da la federación
create table if not exists oficial (
  id text primary key,          -- torneo:<id>, clasif:<id>, plantilla:<equipo>
  data jsonb not null,
  u bigint not null default 0
);
alter table oficial enable row level security;
drop policy if exists club_oficial on oficial;
create policy club_oficial on oficial for select to authenticated using (true);
grant select on oficial to authenticated;

-- competiciones que seguimos (id del grupo = "id" del enlace de la federación)
create table if not exists oficial_config (
  torneo text primary key,
  equipo text not null,          -- senior / juvenil
  temp text not null default '2627',
  t text not null default '17'
);
alter table oficial_config enable row level security;
insert into oficial_config (torneo, equipo) values
  ('1038562', 'senior'),
  ('1038770', 'juvenil')
on conflict (torneo) do nothing;

create or replace function public.isquad(params text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r extensions.http_response;
begin
  perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS', '20000');
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '30000');
  perform extensions.http_set_curlopt('CURLOPT_USERAGENT', 'Mozilla/5.0 (AmicsLaCanonja estadisticas)');
  select * into r from extensions.http_post(
    'https://resultadosbalonmano.isquad.es/maqueta/json/beta.php',
    params, 'application/x-www-form-urlencoded');
  if r.status <> 200 then
    raise exception 'La federación respondió % : %', r.status, left(r.content, 200);
  end if;
  return r.content::jsonb;
end $$;

create or replace function public.sync_isquad() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  c record; tor jsonb; cla jsonb; p jsonb; rid text; n int := 0; np int := 0;
  ahora bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  for c in select * from oficial_config loop
    tor := isquad('tipo=torneo&id=' || c.torneo);
    insert into oficial values ('torneo:' || c.torneo, tor || jsonb_build_object('equipo', c.equipo), ahora)
      on conflict (id) do update set data = excluded.data, u = excluded.u;
    cla := isquad('tipo=clasificacion&id=' || c.torneo);
    insert into oficial values ('clasif:' || c.torneo, cla || jsonb_build_object('equipo', c.equipo), ahora)
      on conflict (id) do update set data = excluded.data, u = excluded.u;
    for rid in
      select distinct x from (
        select jsonb_array_elements(tor -> 'partidos') -> 'l' ->> 'id' as x
        union
        select jsonb_array_elements(tor -> 'partidos') -> 'v' ->> 'id'
      ) s where x is not null
    loop
      begin
        p := isquad(format('tipo=plantilla&team=%s&id=%s&t=%s&temp=%s', rid, c.torneo, c.t, c.temp));
        insert into oficial values ('plantilla:' || rid, p, ahora)
          on conflict (id) do update set data = excluded.data, u = excluded.u;
        np := np + 1;
      exception when others then null;
      end;
    end loop;
    n := n + 1;
  end loop;
  return format('Listo: %s competiciones y %s plantillas', n, np);
end $$;

revoke all on function public.isquad(text) from public, anon, authenticated;
revoke all on function public.sync_isquad() from public, anon;
grant execute on function public.sync_isquad() to authenticated;

-- cada día a las 6:00 (hora UTC) y los sábados y domingos también a las 22:00
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname in ('federacion-diaria', 'federacion-finde');
end $$;
select cron.schedule('federacion-diaria', '0 6 * * *', 'select public.sync_isquad()');
select cron.schedule('federacion-finde', '0 22 * * 6,0', 'select public.sync_isquad()');

-- primera lectura ahora mismo (tarda hasta un minuto). Si falla, el resto queda instalado igual.
do $$
declare r text;
begin
  r := public.sync_isquad();
  raise notice '%', r;
exception when others then
  raise notice 'No se pudo leer la federación: %', sqlerrm;
end $$;
select id, u from oficial order by id;
