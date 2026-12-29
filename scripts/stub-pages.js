// Every sitemap URL without a page gets index.html with its own meta, so none of them 404.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { createClient } from '@supabase/supabase-js';
import { BASE_URL, withMeta } from './meta.js';

const clip = (text) => (text || '').replace(/\s+/g, ' ').trim().slice(0, 160);

async function fetchAll(query) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query().order('id').range(from, from + 999);
    if (error) {
      console.warn(`stubs: ${error.message}`);
      return rows;
    }
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

// same wording the pages set themselves
async function pageMeta() {
  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
  const [care, topics, questions] = await Promise.all([
    fetchAll(() =>
      supabase.from('care_resources').select('id, milestone, name, city, description').eq('status', 'published'),
    ),
    fetchAll(() => supabase.from('topics').select('id, slug, name, description')),
    fetchAll(() => supabase.from('questions').select('id, title, topics!inner(slug, name)')),
  ]);
  const meta = new Map();
  for (const r of care) {
    meta.set(`/care/${r.milestone}/${r.id}`, {
      title: `${r.name}${r.city ? ` in ${r.city}` : ''} | UniqueBrains`,
      description:
        clip(r.description) ||
        `Reviews and contact details for ${r.name}, a care resource for neurodivergent individuals and families.`,
    });
  }
  for (const t of topics) {
    meta.set(`/community/${t.slug}`, { title: `${t.name} | UniqueBrains`, description: clip(t.description) });
  }
  for (const q of questions) {
    meta.set(`/community/${q.topics.slug}/question/${q.id}`, {
      title: `${q.title} | UniqueBrains`,
      description: `${q.title} Answers and advice from the ${q.topics.name} community on UniqueBrains.`,
    });
  }
  return meta;
}

// courses and profiles are rendered elsewhere, this only covers the ones that failed
const fallback = (route) => {
  const kind = route.startsWith('/profile/') ? 'Professional profile' : route.startsWith('/courses/') ? 'Course' : 'Page';
  return { title: `${kind} | UniqueBrains`, description: `${kind} on UniqueBrains, for the neurodiverse community.` };
};

export async function writeStubs(outDir, template) {
  const sitemap = readFileSync(join(outDir, 'sitemap.xml'), 'utf-8');
  const missing = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)]
    .map((m) => m[1].slice(BASE_URL.length))
    .filter((route) => !existsSync(join(outDir, route, 'index.html')));
  const meta = await pageMeta();
  for (const route of missing) {
    const dir = join(outDir, route);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), withMeta(template, route, meta.get(route) || fallback(route)));
  }
  console.log(`stubs: ${missing.length} pages`);
}
