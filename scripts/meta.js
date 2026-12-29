// swaps a route's title, description and canonical into the built index.html
export const BASE_URL = 'https://uniquebrains.org';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ENTITIES[c]);

// swap the content="" of a <meta name|property="key"> tag
function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  return html.replace(re, (_, open, close) => open + escapeHtml(value) + close);
}

export function withMeta(template, route, meta) {
  const url = route === '/' ? `${BASE_URL}/` : `${BASE_URL}${route}`;
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(meta.title)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_, open, close) => open + url + close);
  html = setMeta(html, 'name', 'description', meta.description);
  if (meta.keywords) html = setMeta(html, 'name', 'keywords', meta.keywords);
  for (const p of ['og', 'twitter']) {
    html = setMeta(html, 'property', `${p}:title`, meta.title);
    html = setMeta(html, 'property', `${p}:description`, meta.description);
    html = setMeta(html, 'property', `${p}:url`, url);
  }
  return setMeta(html, 'property', 'og:image:alt', meta.title);
}
