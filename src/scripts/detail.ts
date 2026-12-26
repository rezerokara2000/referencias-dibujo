import { el, isWebUrl } from '../lib/dom';
import { getImage } from '../lib/queries';

const root = document.querySelector<HTMLElement>('[data-detail]')!;
const msg = JSON.parse(root.dataset.messages!) as Record<string, string>;
const lang = root.dataset.lang;

const heading = (text: string) => el('h2', { className: 'mb-2 font-semibold text-slate-300' }, text);
const picture = (src: string) =>
  el('a', { href: src, target: '_blank', rel: 'noopener' },
    el('img', { src, alt: '', className: 'w-full rounded-xl' }));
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

async function init() {
  const id = Number(new URLSearchParams(location.search).get('id'));
  try {
    const image = Number.isInteger(id) && id > 0 ? await getImage(id) : null;
    if (!image) return void (root.textContent = msg.notFound);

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

    const media = el('div', { className: 'space-y-4' }, picture(image.url));
    if (image.imagenes_extra.length) {
      media.append(heading(msg.extras),
        el('div', { className: 'grid grid-cols-2 gap-3 sm:grid-cols-3' },
          ...image.imagenes_extra.map((e: any) => picture(e.url))));
    }
    root.replaceChildren(el('div', { className: 'grid gap-8 lg:grid-cols-[2fr_1fr]' }, media, info));
  } catch (error) {
    console.error(error);
    root.textContent = msg.error;
  }
}

init();
