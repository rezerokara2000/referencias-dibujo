import { el, isWebUrl } from '../lib/dom';
import { getImage, getRelated, type Image } from '../lib/queries';
import { setThumb } from '../lib/thumb';

const root = document.querySelector<HTMLElement>('[data-detail]')!;
const msg = JSON.parse(root.dataset.messages!) as Record<string, string>;
const lang = root.dataset.lang;

const heading = (text: string) => el('h2', { className: 'mb-2 font-semibold text-slate-300' }, text);
const chip = (text: string, query: string) =>
  el('a', { href: `/${lang}/?${query}`, className: 'rounded-full bg-slate-800 px-3 py-1 text-sm' }, text);

function swatch(color: string) {
  const dot = el('span', { className: 'size-6 rounded-full border border-white/30' });
  dot.style.backgroundColor = color;
  const label = el('span', {}, color);
  const button = el('button', {
    type: 'button',
    className: 'flex items-center gap-2 rounded-lg bg-slate-800 p-2 text-sm',
  }, dot, label);
  button.onclick = async () => {
    await navigator.clipboard.writeText(color);
    label.textContent = msg.copied;
    setTimeout(() => (label.textContent = color), 1000);
  };
  return button;
}

// Vuelve a la galería con los mismos filtros y página, si venías de ella
function galleryUrl(category: string) {
  try {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && !from.pathname.includes('/imagen')) {
      return `/${lang}${from.pathname.replace(/^\/(es|en)/, '')}${from.search}`;
    }
  } catch {}
  return `/${lang}/${category}/`;
}

function infoPanel(image: any) {
  const info = el('div', { className: 'space-y-6' });
  const name: string | undefined = image.personajes?.nombre;
  if (name) {
    info.append(el('section', {}, heading(msg.characterOne),
      chip(name, `character=${encodeURIComponent(name)}`)));
  }
  const outfit = image.personajes_ropa;
  if (outfit) {
    info.append(el('section', {}, heading(msg.outfit), outfit.nombre));
    const parts = Object.entries(outfit.colores ?? {}) as [string, string | string[]][];
    if (parts.length) {
      info.append(el('section', { className: 'space-y-3' }, heading(msg.colors),
        ...parts.map(([part, codes]) =>
          el('div', {},
            el('p', { className: 'mb-1 text-sm text-slate-400' }, msg[part] ?? part),
            el('div', { className: 'flex flex-wrap gap-2' }, ...[codes].flat().map(swatch))))));
    }
  }
  const tags: string[] = image.imagen_tags.map((t: any) => t.tags.nombre);
  if (tags.length) {
    info.append(el('section', {}, heading(msg.tags),
      el('div', { className: 'flex flex-wrap gap-2' },
        ...tags.map((t) => chip(t, `tag=${encodeURIComponent(t)}`)))));
  }
  if (isWebUrl(image.origen_url)) {
    info.append(el('a', {
      href: image.origen_url, target: '_blank', rel: 'noopener noreferrer',
      className: 'inline-block rounded-lg bg-violet-600 px-4 py-2',
    }, msg.source));
  }
  return info;
}

const button = 'rounded-lg border border-slate-600 px-4 py-2';
const back = el('button', { type: 'button', className: button, hidden: true }, `← ${msg.back}`);
const gallery = el('a', { className: button }, msg.gallery);
const mainImage = el('img', { alt: '', className: 'mx-auto max-h-[75vh] w-auto max-w-full rounded-xl' });
const mainLink = el('a', { target: '_blank', rel: 'noopener', className: 'block' }, mainImage);
const info = el('div');
const strip = el('div', { className: 'grid grid-cols-3 gap-3 sm:grid-cols-5' });
const related = el('section', { hidden: true }, heading(msg.related), strip);

type View = { id: number; url: string };
const viewed: View[] = []; // historial para el botón "Imagen anterior"
const details = new Map<number, any>();
let shown: View;
let request = 0;

async function detailsOf(id: number) {
  if (!details.has(id)) details.set(id, await getImage(id));
  return details.get(id);
}

// Cambia la imagen principal y los datos del costado
async function show(view: View, remember = true) {
  const current = ++request;
  try {
    const image = await detailsOf(view.id);
    if (current !== request || !image) return;
    if (remember && shown && shown.url !== view.url) viewed.push(shown);
    shown = view;
    mainImage.src = view.url;
    mainLink.href = view.url;
    info.replaceChildren(infoPanel(image));
    gallery.href = galleryUrl(image.categoria);
    back.hidden = !viewed.length;
    history.replaceState(null, '', `?id=${view.id}`);
    strip.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-current', String(b.dataset.url === view.url));
    });
  } catch (error) {
    console.error(error);
  }
}

function thumbnail(view: View, source: { url: string; miniatura_url?: string | null }) {
  const img = el('img', { alt: `#${view.id}`, className: 'aspect-[3/4] w-full object-cover' });
  setThumb(img, source);
  const item = el('button', {
    type: 'button',
    className: 'overflow-hidden rounded-lg border-2 border-transparent aria-[current=true]:border-violet-500',
  }, img);
  item.dataset.url = view.url;
  item.onclick = () => {
    show(view);
    mainLink.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  return item;
}

async function init() {
  const id = Number(new URLSearchParams(location.search).get('id'));
  try {
    const image = Number.isInteger(id) && id > 0 ? await detailsOf(id) : null;
    if (!image) return void (root.textContent = msg.notFound);

    root.replaceChildren(
      el('div', { className: 'mb-4 flex flex-wrap gap-2' }, back, gallery),
      el('div', { className: 'grid gap-8 lg:grid-cols-[2fr_1fr]' },
        el('div', { className: 'space-y-4' }, mainLink, related), info));
    await show({ id, url: image.url });

    // Si fallan las relacionadas, la imagen principal se sigue viendo
    const others: Image[] = await getRelated(id).catch((error) => {
      console.error(error);
      return [];
    });
    const extras: Image[] = image.imagenes_extra;
    if (!others.length && !extras.length) return;
    strip.append(
      thumbnail({ id, url: image.url }, image),
      ...others.map((o) => thumbnail({ id: o.id, url: o.url }, o)),
      // Las "extra" no tienen datos propios: conservan los de la imagen de origen
      ...extras.map((e) => thumbnail({ id, url: e.url }, e)));
    related.hidden = false;
    strip.querySelector('button')!.setAttribute('aria-current', String(shown.url === image.url));
  } catch (error) {
    console.error(error);
    root.textContent = msg.error;
  }
}

back.onclick = () => {
  const view = viewed.pop();
  if (view) show(view, false);
};

init();
