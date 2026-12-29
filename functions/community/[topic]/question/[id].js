// Cloudflare Pages only. A question asked since the last build has no file yet, so build one here.
import { BASE_URL, escapeHtml, withMeta } from '../../../../scripts/meta.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url);
  const asset = (path) => env.ASSETS.fetch(new URL(path, url));

  const file = await env.ASSETS.fetch(request);
  if (file.status !== 404) return file;

  const shell = await (await asset('/app-shell')).text();

  let question = null;
  if (UUID.test(params.id)) {
    try {
      // public key, written by the build. row level security decides what comes back
      const { url: api, anonKey } = await (await asset('/public-env.json')).json();
      const query = new URLSearchParams({ select: 'title,topics!inner(slug,name)', id: `eq.${params.id}` });
      const res = await fetch(`${api}/rest/v1/questions?${query}`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      });
      if (!res.ok) throw new Error(`supabase ${res.status}`);
      [question] = await res.json();
    } catch (e) {
      console.error(e);
      // the app still loads, crawlers come back later
      return page(shell, url, 503, 'no-store');
    }
  }

  if (!question) {
    const html = shell
      .replace(/<title>[^<]*<\/title>/, '<title>Question not found | UniqueBrains</title>')
      .replace(/(<meta name="robots" content=")[^"]*/, '$1noindex, nofollow')
      .replace(/<link rel="canonical"[^>]*>/, '');
    return page(html, url, 404, 'public, max-age=60');
  }

  const { title, topics } = question;
  const route = `/community/${encodeURIComponent(topics.slug)}/question/${params.id}`;
  const body = `<main><h1>${escapeHtml(title)}</h1><p><a href="${BASE_URL}/community/${encodeURIComponent(topics.slug)}">${escapeHtml(topics.name)}</a></p></main>`;
  const html = withMeta(shell, route, {
    title: `${title} | UniqueBrains`,
    description: `${title} Answers and advice from the ${topics.name} community on UniqueBrains.`,
  }).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  return page(html, url, 200, 'public, max-age=60, s-maxage=300');
}

export const onRequestHead = onRequestGet;

function page(html, url, status, cache) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache };
  // _headers skips function responses
  if (url.hostname.endsWith('.pages.dev')) headers['X-Robots-Tag'] = 'noindex';
  return new Response(html, { status, headers });
}
