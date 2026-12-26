import { supabase } from './supabase';

export const PAGE_SIZE = 20;

export type Image = {
  id: number;
  url: string;
  miniatura_url: string | null;
  origen_url: string | null;
  personajes?: { nombre: string } | null;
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
    .select('id, url, miniatura_url, personajes(nombre)')
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return { images: data as unknown as Image[], total: count ?? 0 };
}

export async function getRelated(id: number) {
  const { data, error } = await supabase.rpc('obtener_relacionadas', { p_id: id });
  if (error) throw error;
  return data as Image[];
}

export async function getFilterOptions() {
  const [characters, tags] = await Promise.all([
    supabase.from('personajes').select('nombre').order('nombre'),
    supabase.rpc('lista_tags'),
  ]);
  if (characters.error) throw characters.error;
  if (tags.error) throw tags.error;
  return { characters: characters.data, tags: tags.data as { tipo: string; nombre: string }[] };
}

export async function getImage(id: number) {
  const { data, error } = await supabase
    .from('imagenes')
    .select(`id, url, miniatura_url, origen_url, ropa, pose, fondo,
      personajes(nombre),
      personajes_ropa(nombre, colores)`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as any;
}
