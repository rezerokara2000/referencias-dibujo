-- Instalación desde cero (si ya tienes datos, usa simplificar.sql)
create table personajes (
  id bigint generated always as identity primary key,
  nombre text not null unique              -- 'Emilia'
);

create table personajes_ropa (
  id bigint generated always as identity primary key,
  personaje_id bigint not null references personajes(id) on delete cascade,
  nombre text not null,                    -- 'outfitS4'
  colores jsonb not null default '{}',     -- {"hair":["#..."],"skin":["#..."]}
  unique (personaje_id, nombre),
  unique (id, personaje_id)
);

create table imagenes (
  id bigint generated always as identity primary key,
  url text not null,
  miniatura_url text,
  origen_url text,
  personaje_id bigint references personajes(id),
  personaje_ropa_id bigint,
  ropa  text[] not null default '{}',
  pose  text[] not null default '{}',
  fondo text[] not null default '{}',
  creado_en timestamptz not null default now(),
  foreign key (personaje_ropa_id, personaje_id) references personajes_ropa(id, personaje_id),
  check (personaje_ropa_id is null or personaje_id is not null)
);

do $$
declare t text;
begin
  foreach t in array array['personajes','personajes_ropa','imagenes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "lectura publica" on %I for select using (true)', t);
    execute format('grant select on %I to anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;

-- Personajes: una portada por personaje. Las demás categorías salen según los tags que tenga la imagen.
create function buscar_imagenes(
  p_categoria text default null,
  p_personaje text default null,
  p_tags text[] default '{}'
) returns setof imagenes
language sql stable as $$
  select i.* from imagenes i
  where (p_categoria is null
      or (p_categoria = 'character' and i.id in (
            select min(id) from imagenes where personaje_id is not null group by personaje_id))
      or (p_categoria = 'clothing'   and cardinality(i.ropa)  > 0)
      or (p_categoria = 'pose'       and cardinality(i.pose)  > 0)
      or (p_categoria = 'background' and cardinality(i.fondo) > 0))
    and (p_personaje is null or i.personaje_id in (
      select id from personajes where lower(nombre) = lower(p_personaje)))
    and lower((i.ropa || i.pose || i.fondo)::text)::text[]
        @> lower(coalesce(p_tags, '{}')::text)::text[]
  order by i.creado_en desc, i.id desc;
$$;

-- Relacionadas: mismo personaje; si no tiene personaje, las que compartan algún tag
create function obtener_relacionadas(p_id bigint, p_limite int default 100)
returns setof imagenes
language sql stable as $$
  select i.* from imagenes i
  join imagenes b on b.id = p_id
  where i.id <> b.id
    and case when b.personaje_id is not null then i.personaje_id = b.personaje_id
             else (i.ropa || i.pose || i.fondo) && (b.ropa || b.pose || b.fondo) end
  order by i.id
  limit p_limite;
$$;

-- Lista de tags usados (para el buscador)
create function lista_tags()
returns table (tipo text, nombre text)
language sql stable as $$
  select 'clothing', lower(unnest(ropa)) from imagenes
  union select 'pose', lower(unnest(pose)) from imagenes
  union select 'background', lower(unnest(fondo)) from imagenes
  order by 2;
$$;

grant execute on function buscar_imagenes, obtener_relacionadas, lista_tags
  to anon, authenticated, service_role;
