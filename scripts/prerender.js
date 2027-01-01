// After the meta stubs exist, render the public pages in headless Chrome and write the HTML back,
// so crawlers see real content. main.tsx hydrates it and reuses the React Query cache saved here.
// Usage: node scripts/prerender.js [outDir]  (default: docs)
import { createServer } from 'http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { extname, join, normalize } from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import puppeteer from 'puppeteer';
import { milestones } from './milestones.js';
import { writeStubs } from './stub-pages.js';

dotenv.config();

const outDir = process.argv[2] || process.env.OUT_DIR || 'docs';
// every question in the sitemap, the API returns at most 1000 rows
const MAX_QUESTIONS = 1000;
const MAX_CARE_RESOURCES = 500;
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain', '.xml': 'application/xml', '.map': 'application/json',
};

const staticRoutes = [
  '/', '/courses', '/content', '/content/neurodiversity', '/content/sensory-differences',
  '/content/hygiene-guide', '/community', '/care', '/privacy-policy', '/terms-of-service', '/professionals', '/verification', '/about', '/teach',
  ...milestones.map((m) => `/care/${m.id}`),
];

async function dynamicRoutes() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const supabase = createClient(url, key);
  const routes = [];
  const topics = await supabase.from('topics').select('slug');
  if (topics.error) console.warn(`prerender: topics skipped (${topics.error.message})`);
  for (const t of topics.data || []) routes.push(`/community/${t.slug}`);
  const qs = await supabase
    .from('questions')
    .select('id, topics!inner(slug)')
    .order('created_at', { ascending: false })
    .limit(MAX_QUESTIONS);
  if (qs.error) console.warn(`prerender: questions skipped (${qs.error.message})`);
  for (const q of qs.data || []) routes.push(`/community/${q.topics.slug}/question/${q.id}`);
  const courses = await supabase.from('courses').select('instructor_id').eq('is_published', true);
  if (courses.error) console.warn(`prerender: instructors skipped (${courses.error.message})`);
  const pros = await supabase.from('profiles').select('id').eq('is_verified_professional', true);
  if (pros.error) console.warn(`prerender: verified professionals skipped (${pros.error.message})`);
  const instructorIds = new Set([
    ...(courses.data || []).map((c) => c.instructor_id),
    ...(pros.data || []).map((p) => p.id),
  ]);
  for (const id of instructorIds) {
    if (id) routes.push(`/profile/${id}`);
  }
  const care = await supabase
    .from('care_resources')
    .select('id, milestone')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(MAX_CARE_RESOURCES);
  if (care.error) console.warn(`prerender: care resources skipped (${care.error.message})`);
  for (const r of care.data || []) {
    if (r.milestone && r.id) routes.push(`/care/${r.milestone}/${r.id}`);
  }
  return routes;
}

const home = readFileSync(join(outDir, 'index.html'), 'utf-8');
const root = normalize(join(process.cwd(), outDir));
// for functions/ on Cloudflare: the page before prerendering, and the public Supabase settings
writeFileSync(join(outDir, 'app-shell.html'), home);
writeFileSync(
  join(outDir, 'public-env.json'),
  JSON.stringify({ url: process.env.VITE_SUPABASE_URL, anonKey: process.env.VITE_SUPABASE_ANON_KEY }),
);

// serves outDir like GitHub Pages, with the untouched index.html for routes that have no file
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = normalize(join(root, path));
  if (!file.startsWith(root)) file = root;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const isIndex = file === join(root, 'index.html');
  if (!existsSync(file) || isIndex) {
    if (extname(path) && extname(path) !== '.html' && !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' }).end(isIndex || !existsSync(file) ? home : '');
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
let done = 0;
let failed = 0;

async function render(route) {
  const page = await browser.newPage();
  try {
    await page.setUserAgent(`${await browser.userAgent()} ReactSnap`);
    // only our own files and Supabase; fonts, tiles, analytics and the rest add nothing
    await page.setRequestInterception(true);
    page.on('request', (r) => {
      const u = r.url();
      if (u.startsWith(origin) || u.includes('.supabase.co')) r.continue();
      else r.abort();
    });
    await page.goto(origin + route, { waitUntil: 'networkidle0', timeout: 45000 });
    await page.waitForFunction(() => window.__queryClient && !window.__queryClient.isFetching(), {
      timeout: 20000,
    });
    // let state settle after the last fetch lands
    await new Promise((r) => setTimeout(r, 300));
    const { html, cache, text } = await page.evaluate(() => {
      // care lists run to thousands of rows, so keep just the ones on screen
      const label = 'View details for ';
      const shown = new Set(
        [...document.querySelectorAll(`article button[aria-label^="${label}"]`)].map((b) =>
          b.getAttribute('aria-label').slice(label.length),
        ),
      );
      const queries = window.__queryClient
        .getQueryCache()
        .getAll()
        .filter((q) => q.state.status === 'success')
        .map(({ queryKey: key, state: { data } }) =>
          key[0] === 'care' && key[1] === 'resources'
            ? { key, data: data.filter((r) => shown.has(r.name)), partial: true }
            : { key, data },
        );
      return {
        html: document.documentElement.outerHTML,
        cache: queries,
        text: document.getElementById('root')?.innerText || '',
      };
    });
    if (text.trim().length < 80) throw new Error('page rendered almost nothing');
    const data = JSON.stringify(cache).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
    let withHead = html;
    const dir = join(outDir, route);
    // routes with a meta stub keep its head, so the title and description from update-meta-tags win
    const stub = join(dir, 'index.html');
    if (route !== '/' && existsSync(stub)) {
      const head = /<head>[\s\S]*<\/head>/.exec(readFileSync(stub, 'utf-8'));
      if (head) withHead = withHead.replace(/<head>[\s\S]*<\/head>/, () => head[0]);
    }
    const out = `<!DOCTYPE html>${withHead.replace('</body>', () => `<script>window.__RQ__=${data}</script></body>`)}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), out);
    done++;
    console.log(`prerender: ${route}`);
  } catch (e) {
    failed++;
    console.warn(`prerender: skipped ${route} (${e.message})`);
  } finally {
    await page.close();
  }
}

const routes = [...staticRoutes, ...(await dynamicRoutes())];
const queue = [...routes];
const workers = Array.from({ length: 4 }, async () => {
  while (queue.length) await render(queue.shift());
});
await Promise.all(workers);

await browser.close();
server.close();
console.log(`prerender: ${done} pages, ${failed} skipped`);
await writeStubs(outDir, home);
// a few misses are fine, a total miss means the setup is broken
if (done === 0) process.exit(1);
