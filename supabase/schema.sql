-- 1. TABLAS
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
  categoria text not null check (categoria in ('character','clothing','pose','background')),
  url text not null,                       -- enlace directo de Imgchest
  miniatura_url text,                      -- opcional (si es null, usar url)
  origen_url text,                         -- opcional (si es null, no se muestra)
  personaje_id bigint references personajes(id),   -- solo UN personaje
  personaje_ropa_id bigint,
  creado_en timestamptz not null default now(),
  foreign key (personaje_ropa_id, personaje_id) references personajes_ropa(id, personaje_id),
  check (personaje_ropa_id is null or personaje_id is not null),
  check (categoria <> 'character' or personaje_id is not null)
);

create table imagenes_extra (
  id bigint generated always as identity primary key,
  imagen_id bigint not null references imagenes(id) on delete cascade,
  url text not null,
  orden int not null default 0
);

create table tags (
  id bigint generated always as identity primary key,
  nombre text not null,                    -- en inglés
  tipo text not null check (tipo in ('clothing','pose','background')),
  unique (nombre, tipo)
);

create table imagen_tags (                 -- varios tags por imagen
  imagen_id bigint references imagenes(id) on delete cascade,
  tag_id bigint references tags(id) on delete cascade,
  primary key (imagen_id, tag_id)
);

create view fondos with (security_invoker = on) as
  select * from imagenes where categoria = 'background';

-- 2. BUSCADOR (la imagen debe tener TODOS los tags pedidos; categoría null = todas)
create or replace function buscar_imagenes(
  p_categoria text default null,
  p_personaje text default null,
  p_tags text[] default '{}'
) returns setof imagenes
language sql stable as $$
  select i.* from imagenes i
  where (p_categoria is null or i.categoria = p_categoria)
    and (p_personaje is null or i.personaje_id in (
      select id from personajes where lower(nombre) = lower(p_personaje)))
    and not exists (
      select 1 from unnest(p_tags) as b(nombre)
      where not exists (
        select 1 from imagen_tags it join tags t on t.id = it.tag_id
        where it.imagen_id = i.id and lower(t.nombre) = lower(b.nombre)))
  order by i.creado_en desc, i.id desc;
$$;

-- 3. SEGURIDAD (el público solo lee)
do $$
declare t text;
begin
  foreach t in array array['personajes','personajes_ropa','imagenes',
                           'imagenes_extra','tags','imagen_tags'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "lectura publica" on %I for select using (true)', t);
    execute format('grant select on %I to anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;
grant select on fondos to anon, authenticated, service_role;
grant execute on function buscar_imagenes to anon, authenticated, service_role;
