import { el } from '../lib/dom';
import { getFilterOptions, searchImages, PAGE_SIZE } from '../lib/queries';
import { setThumb } from '../lib/thumb';

const root = document.querySelector<HTMLElement>('[data-gallery]')!;
const { lang, category } = root.dataset;
const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;

const select = $<HTMLSelectElement>('character');
const finder = $<HTMLInputElement>('finder');
const grid = $('grid');
const status = $('status');
const pager = $('pager');
const prev = $<HTMLButtonElement>('prev');
const next = $<HTMLButtonElement>('next');
const pageLabel = $('counter');
const msg = root.dataset;

const isCharacters = category === 'character'; // solo nombres, sin filtros
const params = new URLSearchParams(isCharacters ? '' : location.search);
const selected = new Set(params.getAll('tag').map((t) => t.toLowerCase()));
let character = params.get('character');
let page = Math.max(1, Math.floor(Number(new URLSearchParams(location.search).get('page'))) || 1);
let request = 0; // descarta respuestas de búsquedas antiguas

// Guarda filtros y página en la URL
function saveUrl() {
  const query = new URLSearchParams();
  if (character) query.set('character', character);
  selected.forEach((t) => query.append('tag', t));
  if (page > 1) query.set('page', String(page));
  history.replaceState(null, '', query.size ? `?${query}` : location.pathname);
}

async function load() {
  const current = ++request;
  saveUrl();
  grid.replaceChildren();
  pager.hidden = true;
  status.textContent = msg.loading!;
  try {
    const { images, total } = await searchImages(
      { categoria: category || null, personaje: character, tags: [...selected] },
      page,
    );
    if (current !== request) return;
    const pages = Math.ceil(total / PAGE_SIZE);
    if (!images.length && page > 1) {
      page = 1;
      return load();
    }
    for (const image of images) {
      const img = el('img', {
        alt: `#${image.id}`,
        className: 'aspect-[3/4] w-full object-cover transition group-hover:scale-105',
      });
      setThumb(img, image);
      const link = el('a', {
        href: `/${lang}/imagen/?id=${image.id}`,
        target: '_blank',
        rel: 'noopener',
        className: 'group block overflow-hidden rounded-xl bg-slate-800',
      }, img);
      if (isCharacters) {
        const name = image.personajes?.nombre ?? '';
        img.alt = name;
        link.append(el('p', { className: 'p-2 text-center font-semibold' }, name));
      }
      grid.append(link);
    }
    pager.hidden = pages <= 1;
    pageLabel.textContent = `${msg.page} ${page} ${msg.of} ${pages}`;
    prev.disabled = page <= 1;
    next.disabled = page >= pages;
    status.textContent = images.length ? '' : msg.empty!;
  } catch (error: any) {
    if (current !== request) return;
    // Página fuera de rango (por ejemplo, ?page=99)
    if (error?.code === 'PGRST103' && page > 1) {
      page = 1;
      return load();
    }
    console.error(error);
    status.textContent = msg.error!;
  }
}

function update() {
  root.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach((b) => {
    b.setAttribute('aria-pressed', String(selected.has(b.dataset.tag!)));
  });
  load();
}

function changeFilters() {
  page = 1;
  update();
}

function goTo(target: number) {
  page = target;
  load();
  root.scrollIntoView({ behavior: 'smooth' });
}

async function init() {
  update();
  if (isCharacters) return;
  try {
    const { characters, tags } = await getFilterOptions();
    for (const { nombre } of characters) select.append(el('option', { value: nombre }, nombre));
    const match = characters.find((c) => c.nombre.toLowerCase() === character?.toLowerCase());
    select.value = match?.nombre ?? '';

    for (const { nombre, tipo } of tags) {
      const value = nombre.toLowerCase();
      const button = el('button', {
        type: 'button',
        className:
          'rounded-full border border-slate-600 px-3 py-1 text-sm aria-pressed:border-violet-400 aria-pressed:bg-violet-600',
      }, nombre);
      button.dataset.tag = value;
      button.setAttribute('aria-pressed', String(selected.has(value)));
      button.onclick = () => {
        selected.has(value) ? selected.delete(value) : selected.add(value);
        changeFilters();
      };
      $(`group-${tipo}`).append(button);
    }
  } catch (error) {
    console.error(error);
  }
}

select.onchange = () => {
  character = select.value || null;
  changeFilters();
};
finder.oninput = () => {
  const text = finder.value.trim().toLowerCase();
  root.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach((b) => {
    b.hidden = !b.dataset.tag!.includes(text);
  });
};
$<HTMLButtonElement>('clear').onclick = () => {
  selected.clear();
  character = null;
  select.value = '';
  finder.value = '';
  finder.dispatchEvent(new Event('input'));
  changeFilters();
};
prev.onclick = () => goTo(page - 1);
next.onclick = () => goTo(page + 1);

init();
