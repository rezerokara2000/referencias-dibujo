-- Simplifica la base: quedan personajes, personajes_ropa e imagenes.
-- No borra datos: lo anterior se guarda en el esquema "respaldo". Ejecutar UNA sola vez.
begin;

create schema respaldo;
create table respaldo.imagenes as select * from imagenes;

drop view if exists fondos;
drop function if exists buscar_imagenes(text, text, text[]);
drop function if exists obtener_relacionadas(bigint, int);

alter table imagenes
  add column ropa  text[] not null default '{}',
  add column pose  text[] not null default '{}',
  add column fondo text[] not null default '{}';

-- Los tags pasan a la misma fila de la imagen
update imagenes i set
  ropa  = array(select t.nombre from imagen_tags it join tags t on t.id = it.tag_id
                where it.imagen_id = i.id and t.tipo = 'clothing'),
  pose  = array(select t.nombre from imagen_tags it join tags t on t.id = it.tag_id
                where it.imagen_id = i.id and t.tipo = 'pose'),
  fondo = array(select t.nombre from imagen_tags it join tags t on t.id = it.tag_id
                where it.imagen_id = i.id and t.tipo = 'background');

-- Las imágenes "extra" pasan a ser imágenes normales
insert into imagenes (categoria, url, miniatura_url, personaje_id, personaje_ropa_id, creado_en)
select i.categoria, e.url, e.miniatura_url, i.personaje_id, i.personaje_ropa_id, i.creado_en
from imagenes_extra e join imagenes i on i.id = e.imagen_id
order by e.imagen_id, e.orden;

alter table imagenes drop column categoria cascade;

alter table imagen_tags set schema respaldo;
alter table tags set schema respaldo;
alter table imagenes_extra set schema respaldo;
alter table imagenes_relacionadas set schema respaldo;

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

notify pgrst, 'reload schema';
commit;
