-- Amics La Canonja: tablas para la app de estadísticas
-- Pegar entero en Supabase > SQL Editor > Run

create table if not exists equipos (
  id text primary key,
  data jsonb not null,
  u bigint not null default 0
);
create table if not exists partidos (
  id text primary key,
  data jsonb not null,
  u bigint not null default 0
);
-- cada móvil guarda sus propias acciones de cada partido en una fila
create table if not exists eventos (
  partido text not null,
  dispositivo text not null,
  data jsonb not null,
  u bigint not null default 0,
  primary key (partido, dispositivo)
);

alter table equipos enable row level security;
alter table partidos enable row level security;
alter table eventos enable row level security;

-- solo usuarios con sesión iniciada (los que des de alta) leen y escriben
drop policy if exists club_equipos on equipos;
drop policy if exists club_partidos on partidos;
drop policy if exists club_eventos on eventos;
create policy club_equipos on equipos for all to authenticated using (true) with check (true);
create policy club_partidos on partidos for all to authenticated using (true) with check (true);
create policy club_eventos on eventos for all to authenticated using (true) with check (true);

-- cambios en directo entre móviles
do $$ begin
  begin alter publication supabase_realtime add table equipos; exception when others then null; end;
  begin alter publication supabase_realtime add table partidos; exception when others then null; end;
  begin alter publication supabase_realtime add table eventos; exception when others then null; end;
end $$;

-- permisos para usuarios con sesión (en proyectos nuevos no siempre vienen por defecto)
grant usage on schema public to authenticated;
grant select, insert, update, delete on equipos, partidos, eventos to authenticated;
