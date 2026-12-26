import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.PUBLIC_SUPABASE_URL ?? '').trim();
const key = (import.meta.env.PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

// Con una URL mal escrita se muestra el mensaje de error en vez de una página vacía
export const supabase = createClient(
  /^https?:\/\//.test(url) ? url : 'https://missing.invalid',
  key || 'missing',
);
