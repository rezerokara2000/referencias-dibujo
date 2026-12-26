import { el } from '../lib/dom';
import { getFilterOptions, searchImages, PAGE_SIZE } from '../lib/queries';

const root = document.querySelector<HTMLElement>('[data-gallery]')!;
const { lang, category } = root.dataset;
const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;

const select = $<HTMLSelectElement>('character');
const finder = $<HTMLInputElement>('finder');
const grid = $('grid');
const status = $('status');
const more = $<HTMLButtonElement>('more');
const msg = root.dataset;

const params = new URLSearchParams(location.search);
const selected = new Set(params.getAll('tag').map((t) => t.toLowerCase()));
let character = params.get('character');
let page = 0;
let request = 0; // descarta respuestas de búsquedas antiguas

async function load(reset: boolean) {
  const current = ++request;
  if (reset) {
    page = 0;
    grid.replaceChildren();
  }
  more.hidden = true;
  status.textContent = msg.loading!;
  try {
    const images = await searchImages(
      { categoria: category || null, personaje: character, tags: [...selected] },
      page,
    );
    if (current !== request) return;
    for (const image of images) {
      const img = el('img', {
        src: image.miniatura_url || image.url,
        alt: `#${image.id}`,
        loading: 'lazy',
        className: 'aspect-[3/4] w-full object-cover transition group-hover:scale-105',
      });
      grid.append(
        el('a', {
          href: `/${lang}/imagen/?id=${image.id}`,
          target: '_blank',
          rel: 'noopener',
          className: 'group block overflow-hidden rounded-xl bg-slate-800',
        }, img),
      );
    }
    page++;
    more.hidden = images.length < PAGE_SIZE;
    status.textContent = grid.children.length ? '' : msg.empty!;
  } catch (error) {
    console.error(error);
    if (current !== request) return;
    status.textContent = msg.error!;
  }
}

function update() {
  const next = new URLSearchParams();
  if (character) next.set('character', character);
  selected.forEach((t) => next.append('tag', t));
  history.replaceState(null, '', next.size ? `?${next}` : location.pathname);
  root.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach((b) => {
    b.setAttribute('aria-pressed', String(selected.has(b.dataset.tag!)));
  });
  load(true);
}

async function init() {
  update();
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
        update();
      };
      $(`group-${tipo}`).append(button);
    }
  } catch (error) {
    console.error(error);
  }
}

select.onchange = () => {
  character = select.value || null;
  update();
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
  update();
};
more.onclick = () => load(false);

init();
