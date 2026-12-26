import { supabase } from './supabase';

export const PAGE_SIZE = 20;

export type Image = {
  id: number;
  categoria: string;
  url: string;
  miniatura_url: string | null;
  origen_url: string | null;
};

export type Filters = { categoria: string | null; personaje: string | null; tags: string[] };

export async function searchImages(f: Filters, page: number) {
  const from = (page - 1) * PAGE_SIZE;
  const { data, error, count } = await supabase
    .rpc(
      'buscar_imagenes',
      { p_categoria: f.categoria, p_personaje: f.personaje, p_tags: f.tags },
      { count: 'exact' },
    )
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return { images: data as Image[], total: count ?? 0 };
}

export async function getRelated(id: number) {
  const { data, error } = await supabase.rpc('obtener_relacionadas', { p_id: id });
  if (error) throw error;
  return data as Image[];
}

export async function getFilterOptions() {
  const [characters, tags] = await Promise.all([
    supabase.from('personajes').select('nombre').order('nombre'),
    supabase.from('tags').select('nombre,tipo').order('nombre'),
  ]);
  if (characters.error) throw characters.error;
  if (tags.error) throw tags.error;
  return { characters: characters.data, tags: tags.data };
}

export async function getImage(id: number) {
  const { data, error } = await supabase
    .from('imagenes')
    .select(`id, categoria, url, miniatura_url, origen_url,
      personajes(nombre),
      personajes_ropa(nombre, colores),
      imagenes_extra(url, miniatura_url, orden),
      imagen_tags(tags(nombre))`)
    .eq('id', id)
    .order('orden', { referencedTable: 'imagenes_extra' })
    .maybeSingle();
  if (error) throw error;
  return data as any;
}
