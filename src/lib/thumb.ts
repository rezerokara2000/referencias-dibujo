// Miniatura: usa miniatura_url si existe; si no, la genera wsrv.nl (servicio gratuito externo).
// Si la miniatura falla, carga la imagen original.
export function setThumb(img: HTMLImageElement, image: { url: string; miniatura_url?: string | null }) {
  img.loading = 'lazy';
  img.decoding = 'async';
  img.onerror = () => {
    img.onerror = null;
    img.src = image.url;
  };
  img.src =
    image.miniatura_url ||
    `https://wsrv.nl/?url=${encodeURIComponent(image.url)}&w=400&output=webp`;
}
