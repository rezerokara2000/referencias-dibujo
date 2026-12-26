import { supabase } from './supabase';

export const PAGE_SIZE = 48;

export type Image = {
  id: number;
  categoria: string;
  url: string;
  miniatura_url: string | null;
  origen_url: string | null;
};

export type Filters = { categoria: string | null; personaje: string | null; tags: string[] };

export async function searchImages(f: Filters, page: number): Promise<Image[]> {
  const { data, error } = await supabase
    .rpc('buscar_imagenes', { p_categoria: f.categoria, p_personaje: f.personaje, p_tags: f.tags })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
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
    .select(`id, categoria, url, origen_url,
      personajes(nombre),
      personajes_ropa(nombre, colores),
      imagenes_extra(url, orden),
      imagen_tags(tags(nombre))`)
    .eq('id', id)
    .order('orden', { referencedTable: 'imagenes_extra' })
    .maybeSingle();
  if (error) throw error;
  return data as any;
}
