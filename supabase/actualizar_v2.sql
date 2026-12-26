-- Actualización v2: NO borra ni modifica tus datos. Se puede ejecutar más de una vez.
alter table imagenes_extra add column if not exists miniatura_url text;

create table if not exists imagenes_relacionadas (
  imagen_id bigint not null references imagenes(id) on delete cascade,
  relacionada_id bigint not null references imagenes(id) on delete cascade,
  primary key (imagen_id, relacionada_id),
  check (imagen_id <> relacionada_id)
);

alter table imagenes_relacionadas enable row level security;
drop policy if exists "lectura publica" on imagenes_relacionadas;
create policy "lectura publica" on imagenes_relacionadas for select using (true);
grant select on imagenes_relacionadas to anon, authenticated;
grant all on imagenes_relacionadas to service_role;

-- Relacionadas = las que unas a mano (en cualquier sentido) + las del mismo personaje
create or replace function obtener_relacionadas(p_id bigint, p_limite int default 12)
returns setof imagenes
language sql stable as $$
  with manual as (
    select relacionada_id as id from imagenes_relacionadas where imagen_id = p_id
    union
    select imagen_id from imagenes_relacionadas where relacionada_id = p_id
  )
  select i.* from imagenes i
  join imagenes b on b.id = p_id
  where i.id <> b.id
    and (i.id in (select id from manual) or i.personaje_id = b.personaje_id)
  order by (i.id in (select id from manual)) desc, i.creado_en desc, i.id desc
  limit p_limite;
$$;
grant execute on function obtener_relacionadas to anon, authenticated, service_role;
