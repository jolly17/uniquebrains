// Cloudflare Pages only. A care listing added since the last build has no file yet, so build one here.
import { BASE_URL, escapeHtml } from '../../../scripts/meta.js';
import { servePublicRow } from '../../_page.js';

const clip = (text) => (text || '').replace(/\s+/g, ' ').trim().slice(0, 160);

export const onRequestGet = ({ request, env, params }) =>
  servePublicRow({
    request,
    env,
    id: params.resourceId,
    table: 'care_resources',
    select: 'milestone,name,city,description',
    filters: { status: 'eq.published' },
    notFoundTitle: 'Resource not found | UniqueBrains',
    render: ({ milestone, name, city, description }) => {
      const place = city ? `<p>${escapeHtml(city)}</p>` : '';
      const summary = description ? `<p>${escapeHtml(description)}</p>` : '';
      return {
        route: `/care/${encodeURIComponent(milestone)}/${params.resourceId}`,
        title: `${name}${city ? ` in ${city}` : ''} | UniqueBrains`,
        description:
          clip(description) ||
          `Reviews and contact details for ${name}, a care resource for neurodivergent individuals and families.`,
        body: `<main><h1>${escapeHtml(name)}</h1>${place}${summary}<p><a href="${BASE_URL}/care/${encodeURIComponent(milestone)}">${escapeHtml(milestone)}</a></p></main>`,
      };
    },
  });

export const onRequestHead = onRequestGet;
