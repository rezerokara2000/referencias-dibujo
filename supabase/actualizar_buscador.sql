-- Solo si ya habías ejecutado el SQL anterior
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

