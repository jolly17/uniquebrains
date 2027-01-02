// Cloudflare Pages only. A question asked since the last build has no file yet, so build one here.
import { BASE_URL, escapeHtml } from '../../../../scripts/meta.js';
import { servePublicRow } from '../../../_page.js';

export const onRequestGet = ({ request, env, params }) =>
  servePublicRow({
    request,
    env,
    id: params.id,
    table: 'questions',
    select: 'title,topics!inner(slug,name)',
    notFoundTitle: 'Question not found | UniqueBrains',
    render: ({ title, topics }) => ({
      route: `/community/${encodeURIComponent(topics.slug)}/question/${params.id}`,
      title: `${title} | UniqueBrains`,
      description: `${title} Answers and advice from the ${topics.name} community on UniqueBrains.`,
      body: `<main><h1>${escapeHtml(title)}</h1><p><a href="${BASE_URL}/community/${encodeURIComponent(topics.slug)}">${escapeHtml(topics.name)}</a></p></main>`,
    }),
  });

export const onRequestHead = onRequestGet;
