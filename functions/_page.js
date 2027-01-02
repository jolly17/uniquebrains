// Shared Cloudflare Pages Function helper for rendering public Supabase rows on demand.
import { withMeta } from '../scripts/meta.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function servePublicRow({
  request,
  env,
  id,
  table,
  select,
  filters = {},
  notFoundTitle,
  render,
}) {
  const url = new URL(request.url);
  const asset = (path) => env.ASSETS.fetch(new URL(path, url));

  const file = await env.ASSETS.fetch(request);
  if (file.status !== 404) return file;

  const shell = await (await asset('/app-shell')).text();

  let row = null;
  if (UUID.test(id)) {
    try {
      // public key, written by the build. row level security decides what comes back
      const { url: api, anonKey } = await (await asset('/public-env.json')).json();
      const query = new URLSearchParams({ select, id: `eq.${id}`, ...filters });
      const res = await fetch(`${api}/rest/v1/${table}?${query}`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      });
      if (!res.ok) throw new Error(`supabase ${res.status}`);
      [row] = await res.json();
    } catch (e) {
      console.error(e);
      // the app still loads, crawlers come back later
      return page(shell, url, 503, 'no-store');
    }
  }

  if (!row) {
    const html = shell
      .replace(/<title>[^<]*<\/title>/, () => `<title>${notFoundTitle}</title>`)
      .replace(/(<meta name="robots" content=")[^"]*/, '$1noindex, nofollow')
      .replace(/<link rel="canonical"[^>]*>/, '');
    return page(html, url, 404, 'public, max-age=60');
  }

  const { route, title, description, body } = render(row);
  const html = withMeta(shell, route, { title, description }).replace(
    '<div id="root"></div>',
    () => `<div id="root">${body}</div>`,
  );
  return page(html, url, 200, 'public, max-age=60, s-maxage=300');
}

function page(html, url, status, cache) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache };
  // _headers skips function responses
  if (url.hostname.endsWith('.pages.dev')) headers['X-Robots-Tag'] = 'noindex';
  return new Response(html, { status, headers });
}
