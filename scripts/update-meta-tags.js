// After vite build, copy index.html into <out>/<route>/index.html with that route's meta,
// so link previews and crawlers get the right title/description without a browser.
// Usage: node scripts/update-meta-tags.js [outDir]  (default: docs)
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { milestones } from './milestones.js';

const BASE_URL = 'https://uniquebrains.org';
const outDir = process.argv[2] || process.env.OUT_DIR || 'docs';

const routes = {
  '/': {
    title: 'UniqueBrains - Where the Neurodiverse Community Connects and Thrives',
    description: 'A platform built for neurodivergent individuals and families. Learn with free courses, connect with supportive community, access curated content, and find care resources—all in one place.',
    keywords: 'neurodiversity, neurodivergent, ADHD, autism, dyslexia, online learning, community support, care resources, neurodiverse platform, special education'
  },
  '/courses': {
    title: 'Free Courses for Neurodivergent Learners | UniqueBrains',
    description: 'Explore free courses designed for neurodivergent learners. Anyone can teach, anyone can learn. Connect with passionate instructors who celebrate unique learning styles.',
    keywords: 'neurodiversity courses, neurodivergent learning, ADHD courses, autism courses, dyslexia courses, free online learning, special education courses'
  },
  '/community': {
    title: 'Community Support for Neurodiverse Families | UniqueBrains',
    description: 'Connect with other parents, share experiences, and get support from people who understand. Join our supportive community for neurodiverse families.',
    keywords: 'neurodiversity community, parent support, ADHD support, autism support, neurodiverse families, parenting community'
  },
  '/content': {
    title: 'Neurodiversity Content & Resources | UniqueBrains',
    description: 'Tired of explaining the same things over and over to family, teachers, and friends who just don\'t get it? Use our curated content to help them finally understand your world.',
    keywords: 'neurodiversity resources, autism resources, ADHD resources, neurodivergent content, special education resources'
  },
  '/content/neurodiversity': {
    title: 'Understanding Neurodiversity | UniqueBrains',
    description: 'Learn about neurodiversity and how different brains work. Resources to help explain neurodivergent experiences to others.',
    keywords: 'neurodiversity, neurodivergent, ADHD, autism, dyslexia, understanding neurodiversity'
  },
  '/content/sensory-differences': {
    title: 'Sensory Differences & Processing | UniqueBrains',
    description: 'Understanding sensory processing differences in neurodivergent individuals. Resources for families and educators.',
    keywords: 'sensory processing, sensory differences, autism sensory, ADHD sensory, neurodivergent sensory'
  },
  '/content/hygiene-guide': {
    title: 'Hygiene Guide for Autistic Individuals | UniqueBrains',
    description: 'A practical guide for supporting autistic individuals through hygiene milestones with sensory and cognitive strategies.',
    keywords: 'autism hygiene, hygiene milestones, sensory strategies, self-care skills, autism parenting, neurodivergent daily living'
  },
  '/care': {
    title: 'Care Roadmap for Neurodivergent Individuals | UniqueBrains',
    description: 'Navigate your care journey from diagnosis to employment. Find therapists, schools, and services with our interactive roadmap for neurodivergent individuals and families.',
    keywords: 'neurodiversity care, autism services, ADHD support, special education, therapy services, neurodivergent resources, care roadmap'
  },
  '/benefits': {
    title: 'Discounts & Benefits for Disabled People and Carers | UniqueBrains',
    description: 'Free carer tickets, concessions and access discounts for disabled people and carers, checked against each company\'s own page. See what proof to bring and how to claim.',
    keywords: 'carer tickets, disability discounts, access schemes, concessions, free carer ticket, CEA card, Access Card, disabled persons railcard'
  },
  '/privacy-policy': {
    title: 'Privacy Policy | UniqueBrains',
    description: 'How UniqueBrains collects, uses, and protects your personal information when you use our platform.',
  },
  '/terms-of-service': {
    title: 'Terms of Service | UniqueBrains',
    description: 'The terms and conditions for using UniqueBrains, including accounts, courses, community, and instructor responsibilities.',
  },
  '/professionals': {
    title: 'For professionals | UniqueBrains',
    description: 'Offer sessions, answer questions as a verified professional, and claim your listing in the UniqueBrains care directory.',
  },
  '/teach': {
    title: 'Teach on UniqueBrains | UniqueBrains',
    description: 'Share your skills, creativity, or passion with neurodivergent learners and their families.',
  },
  '/verification': {
    title: 'How verification works | UniqueBrains',
    description: 'What the verified professional badge on UniqueBrains means, how we check it, and what it does not mean.',
  },
};

// one stub per care milestone, same text the page sets
for (const m of milestones) {
  routes[`/care/${m.id}`] = {
    title: `${m.title} Support for Neurodivergent Families | UniqueBrains`,
    description: m.description,
  };
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// swap the content="" of a <meta name|property="key"> tag
function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  return html.replace(re, `$1${esc(value)}$2`);
}

const template = readFileSync(join(outDir, 'index.html'), 'utf-8');

for (const [route, meta] of Object.entries(routes)) {
  const url = route === '/' ? `${BASE_URL}/` : `${BASE_URL}${route}`;
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  html = setMeta(html, 'name', 'description', meta.description);
  if (meta.keywords) html = setMeta(html, 'name', 'keywords', meta.keywords);
  for (const p of ['og', 'twitter']) {
    html = setMeta(html, 'property', `${p}:title`, meta.title);
    html = setMeta(html, 'property', `${p}:description`, meta.description);
    html = setMeta(html, 'property', `${p}:url`, url);
  }
  html = setMeta(html, 'property', 'og:image:alt', meta.title);

  const dir = join(outDir, route);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  console.log(`meta: ${route}`);
}
