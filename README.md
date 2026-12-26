# Referencias para dibujo (Astro + Tailwind + Supabase)

## Instalación (Node 22.12 o superior)
1. Supabase → SQL Editor: ejecuta `supabase/schema.sql`
   (si ya habías creado las tablas, ejecuta solo `supabase/actualizar_buscador.sql`).
2. Opcional: `supabase/ejemplo.sql` (datos de prueba).
3. Copia `.env.example` como `.env` y pon tu URL y clave pública (anon / publishable).
   Nunca uses la clave `service_role` o secreta.
4. `npm install` y `npm run dev` → http://localhost:4321

## Publicar
`npm run build` genera `dist/` (sitio estático: Vercel, Netlify, Cloudflare Pages).
Define las dos variables `PUBLIC_` en el hosting.

## Agregar imágenes (Supabase → Table Editor)
1. `personajes`, y si aplica `personajes_ropa` con `colores`:
   `{"hair":["#3355FF","#CC2233"],"skin":["#FBE3D6"],"blouse":["#FFFFFF"]}`
2. `imagenes`: categoria (`character`, `clothing`, `pose`, `background`) y enlace directo de Imgchest.
3. `tags` (en inglés) y `imagen_tags` para unirlos con la imagen.
4. `imagenes_extra` para las imágenes adjuntas.
