#!/usr/bin/env node
// Scrapes each benefit source page, and when the page text changed asks Claude to
// pull out the offers. New offers land as 'pending', changed published ones as
// 'needs_review'. Nothing goes public without an admin approving it.
//
//   node scripts/scrape-benefits.js                 all active sources
//   node scripts/scrape-benefits.js --limit 5
//   node scripts/scrape-benefits.js --dry-run       reads the seed json, prints, writes nothing
//   node scripts/scrape-benefits.js --force         re-extract even if the page didn't change
//   node scripts/scrape-benefits.js --dump DIR      no AI: save changed pages' text to DIR for parsing by hand
//   node scripts/scrape-benefits.js --import FILE   save offers parsed by hand: [{ url, hash, offers: [...] }]
//
// Without ANTHROPIC_API_KEY the run only reports which pages changed.
//
// Env: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (or `ant auth login`),
// FIRECRAWL_API_KEY (optional, used when a site blocks plain fetch)

import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import * as cheerio from 'cheerio'
import { createHash } from 'crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import dotenv from 'dotenv'

dotenv.config()

const args = process.argv.slice(2)
const DRY = args.includes('--dry-run')
const FORCE = args.includes('--force')
const limitAt = args.indexOf('--limit')
const LIMIT = limitAt >= 0 ? Number(args[limitAt + 1]) : Infinity
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const DUMP = flag('--dump')
const IMPORT = flag('--import')
const HAS_AI = Boolean(process.env.ANTHROPIC_API_KEY)

const UA = 'UniqueBrainsBot/1.0 (+https://uniquebrains.org)'
const MAX_CHARS = 150_000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)

const supabase = DRY
  ? null
  : createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    })
if (!DRY && (!process.env.VITE_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)) {
  console.error('Need VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or use --dry-run)')
  process.exit(1)
}
const claude = HAS_AI ? new Anthropic() : null

// --- fetching -----------------------------------------------------------------

const robotsCache = new Map()
async function allowedByRobots(url) {
  const { origin, pathname } = new URL(url)
  if (!robotsCache.has(origin)) {
    let rules = []
    try {
      const res = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': UA } })
      if (res.ok) rules = parseRobots(await res.text())
    } catch {
      // no robots.txt reachable, treat as allowed
    }
    robotsCache.set(origin, rules)
  }
  return !robotsCache.get(origin).some((p) => p && pathname.startsWith(p))
}

// only the "User-agent: *" group, good enough for our handful of pages
function parseRobots(text) {
  const out = []
  let inStar = false
  for (const raw of text.split('\n')) {
    const line = raw.split('#')[0].trim()
    const [k, ...rest] = line.split(':')
    const v = rest.join(':').trim()
    if (/^user-agent$/i.test(k)) inStar = v === '*'
    else if (inStar && /^disallow$/i.test(k)) out.push(v)
  }
  return out
}

function htmlToText(html) {
  const $ = cheerio.load(html)
  $('script, style, noscript, svg, nav, footer, header, form, iframe').remove()
  const root = $('main').length ? $('main') : $('body')
  return root.text().replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()
}

async function viaFirecrawl(url) {
  const res = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.data?.markdown) throw new Error(`firecrawl ${res.status} ${json.error ?? ''}`.trim())
  return json.data.markdown
}

async function getPageText(url) {
  let blocked = false
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'follow' })
    if (res.ok) {
      const text = htmlToText(await res.text())
      // tiny text usually means a JS-rendered shell
      if (text.length > 400) return { text, via: 'fetch' }
      blocked = true
      // some sites (National Trust) answer bots with a fake 404
    } else if ([401, 403, 404, 429, 503].includes(res.status)) {
      blocked = true
    } else {
      throw new Error(`HTTP ${res.status}`)
    }
  } catch (e) {
    if (!blocked) throw e
  }
  if (!process.env.FIRECRAWL_API_KEY) throw new Error('blocked or JS-only page, set FIRECRAWL_API_KEY')
  return { text: await viaFirecrawl(url), via: 'firecrawl' }
}

// --- extraction -----------------------------------------------------------------

const Offer = z.object({
  title: z.string().describe('Short name of the offer, e.g. "Free carer ticket"'),
  summary: z.string().describe('One or two plain sentences on what you get'),
  discount_text: z.string().describe('The benefit in a few words, e.g. "Free entry for one carer", "50% off"'),
  eligibility: z.string().describe('Who qualifies, as the page states it'),
  proof_required: z.array(z.string()).describe('Documents accepted as proof, e.g. "PIP award letter", "Blue Badge", "CEA card". Empty if none stated'),
  how_to_claim: z.string().describe('Steps to claim, e.g. book online with the carer ticket type, show proof at entry'),
  region: z.string().nullable().describe('Region or venue if the offer is limited to one, else null'),
})
const Extraction = z.object({ offers: z.array(Offer) })

const SYSTEM = `You extract disability and carer concessions from a company's web page for a public catalogue used by disabled people and their families.
Only include offers the page actually states: discounts, free or reduced tickets for disabled people or their carers, concession fares, priority or access passes that come with a price benefit.
Use the page's own facts. Do not guess eligibility or proof that the page does not mention. Write in plain, short sentences.
If the page has no such offer, return an empty offers list.`

async function extract(source, text) {
  if (text.length > MAX_CHARS) {
    console.warn(`  page is ${text.length} chars, sending the first ${MAX_CHARS}`)
    text = text.slice(0, MAX_CHARS)
  }
  const res = await claude.messages.parse({
    model: 'claude-haiku-5-5',
    max_tokens: 16000,
    output_config: { effort: 'low', format: zodOutputFormat(Extraction) },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Company: ${source.company}\nURL: ${source.url}\n\nPage text:\n${text}` }],
  })
  if (res.stop_reason === 'refusal') throw new Error('model refused')
  if (!res.parsed_output) throw new Error(`could not parse output (stop_reason ${res.stop_reason})`)
  return res.parsed_output.offers
}

// --- saving -----------------------------------------------------------------

async function saveOffers(source, offers) {
  const { data: existing, error } = await supabase.from('benefits').select('*').eq('source_id', source.id)
  if (error) throw error
  const bySlug = new Map(existing.map((b) => [b.slug, b]))
  let added = 0
  let changed = 0

  for (const o of offers) {
    const slug = slugify(o.title)
    const prev = bySlug.get(slug)
    const fields = {
      company: source.company,
      title: o.title,
      summary: o.summary,
      discount_text: o.discount_text,
      eligibility: o.eligibility,
      proof_required: o.proof_required,
      how_to_claim: o.how_to_claim,
      region: o.region,
      category: source.category,
      country: source.country,
      source_url: source.url,
    }
    const now = new Date().toISOString()

    if (!prev) {
      const { error } = await supabase.from('benefits').insert({
        ...fields, source_id: source.id, slug, status: 'pending', extracted_json: o, updated_at: now,
      })
      if (error) throw error
      added++
    } else if (JSON.stringify(prev.extracted_json) !== JSON.stringify(o)) {
      // pending rows can just be overwritten, published ones keep showing the approved
      // text until an admin looks at the new extraction
      const patch =
        prev.status === 'pending'
          ? { ...fields, extracted_json: o, updated_at: now }
          : prev.status === 'rejected'
            ? { extracted_json: o, updated_at: now }
            : { extracted_json: o, status: 'needs_review', updated_at: now }
      const { error } = await supabase.from('benefits').update(patch).eq('id', prev.id)
      if (error) throw error
      changed++
    }
  }
  return { added, changed }
}

async function markSource(source, patch) {
  const { error } = await supabase.from('benefit_sources').update(patch).eq('id', source.id)
  if (error) throw error
}

// --- main -----------------------------------------------------------------

async function loadSources() {
  if (DRY) {
    return JSON.parse(readFileSync(new URL('./data/benefit-sources.uk.json', import.meta.url)))
  }
  const { data, error } = await supabase.from('benefit_sources').select('*').eq('active', true).order('company')
  if (error) throw error
  return data
}

if (IMPORT) {
  const parsed = JSON.parse(readFileSync(IMPORT, 'utf8'))
  const all = await loadSources()
  for (const p of parsed) {
    const source = all.find((s) => s.url === p.url)
    if (!source) {
      console.error(`no source for ${p.url}`)
      continue
    }
    const offers = p.offers.map((o) => Extraction.shape.offers.element.parse(o))
    const { added, changed } = await saveOffers(source, offers)
    const now = new Date().toISOString()
    await markSource(source, { content_hash: p.hash, last_checked_at: now, last_changed_at: now, fail_count: 0, last_error: null })
    console.log(`${source.company}: ${offers.length} offers, ${added} new, ${changed} changed`)
  }
  process.exit(0)
}

if (DUMP) mkdirSync(DUMP, { recursive: true })
const sources = (await loadSources()).slice(0, LIMIT)
const totals = { checked: 0, unchanged: 0, extracted: 0, added: 0, changed: 0, failed: 0 }

for (const source of sources) {
  totals.checked++
  console.log(`\n${source.company}  ${source.url}`)
  const now = new Date().toISOString()
  try {
    if (!(await allowedByRobots(source.url))) throw new Error('disallowed by robots.txt')

    const { text, via } = await getPageText(source.url)
    const hash = createHash('sha256').update(text).digest('hex')
    console.log(`  ${text.length} chars via ${via}`)

    if (!FORCE && hash === source.content_hash) {
      totals.unchanged++
      if (!DRY) await markSource(source, { last_checked_at: now, fail_count: 0, last_error: null })
      continue
    }

    if (DUMP) {
      const file = `${DUMP}/${slugify(source.company)}.json`
      writeFileSync(file, JSON.stringify({ company: source.company, url: source.url, hash, text }, null, 1))
      console.log(`  changed, saved to ${file}`)
      continue
    }
    if (!HAS_AI) {
      // leave content_hash alone so the page still shows as changed next time
      totals.extracted++
      console.log('  changed, needs parsing (run with --dump)')
      if (!DRY) await markSource(source, { last_checked_at: now, fail_count: 0, last_error: null })
      continue
    }

    const offers = await extract(source, text)
    totals.extracted++

    if (DRY) {
      console.log(JSON.stringify(offers, null, 2))
    } else {
      const { added, changed } = await saveOffers(source, offers)
      totals.added += added
      totals.changed += changed
      console.log(`  ${offers.length} offers, ${added} new, ${changed} changed`)
      await markSource(source, {
        content_hash: hash, last_checked_at: now, last_changed_at: now, fail_count: 0, last_error: null,
      })
    }
  } catch (e) {
    totals.failed++
    console.error(`  failed: ${e.message}`)
    if (!DRY) {
      await markSource(source, {
        last_checked_at: now, last_error: e.message.slice(0, 500), fail_count: (source.fail_count ?? 0) + 1,
      }).catch((err) => console.error(`  could not record failure: ${err.message}`))
    }
  }
  await sleep(2000)
}

console.log('\n', totals)
