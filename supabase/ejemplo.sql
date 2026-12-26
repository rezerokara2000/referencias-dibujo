-- Datos de prueba (solo en base nueva; cambia enlaces y colores)
insert into personajes (nombre) values ('Emilia');

insert into personajes_ropa (personaje_id, nombre, colores) values
  (1, 'outfitS4', '{"hair":["#E8E6F0","#C9C4DD"],"skin":["#FBE3D6"],"blouse":["#FFFFFF","#6B4E9B"]}');

insert into imagenes (categoria, url, origen_url, personaje_id, personaje_ropa_id) values
  ('character', 'https://cdn.imgchest.com/files/EJEMPLO.png', null, 1, 1);

insert into tags (nombre, tipo) values ('long dress', 'clothing'), ('lying down', 'pose');
insert into imagen_tags values (1, 1), (1, 2);
